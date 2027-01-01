const router = require("express").Router();
const productSchema = require("../models/product");
const { asyncHandler } = require("../middleware/errors");
const { checkNewId, findCreated, isOther, createOnce } = require("../middleware/create-once");

//How much one click on plus or minus changes the amount to buy
const amountByUnit = { sztuk: 1, kilogramów: 1, gram: 100 };

//Create a new product
router.post("/product", checkNewId, asyncHandler(async (req, res) => {
  const { _id } = req.body;
  const created = await findCreated(productSchema, _id);
  if (created) return res.send(await created.populate("categoryId"));

  const productExist = await productSchema.findOne({ name: req.body.name });
  if (isOther(productExist, _id)) return res.status(400).send("product_exist");

  //Create product
  const product = await createOnce(productSchema, _id, {
    name: req.body.name,
    categoryId: req.body.categoryId,
    unit: req.body.unit,
    amount: amountByUnit[req.body.unit],
    amountToBuy: 0,
  });

  //Same shape as in GET /products, so it can be added to a list right away
  res.send(await product.populate("categoryId"));
}));

//Get all products and connect them with category from other collection
router.get("/products", asyncHandler(async (req, res) => {
  //"Find" with empty parametr (object) return all record
  res.send(await productSchema.find({}).populate("categoryId"));
}));

//Get specific product
router.get("/product/:id", asyncHandler(async (req, res) => {
  res.send(await productSchema.findById(req.params.id));
}));

//Delete specific product
router.delete("/product/:id", asyncHandler(async (req, res) => {
  res.send(await productSchema.findByIdAndDelete(req.params.id));
  //Add error when e.g element doesn't exist
}));

//Edit specific product
router.put("/product/update/:id", asyncHandler(async (req, res) => {
  const product = await productSchema.findById(req.params.id);
  if (!product) return res.status(404).send("product_not_found");

  const unitChanged = req.body.unit && req.body.unit !== product.unit;
  product.set(req.body);
  if (unitChanged) product.amount = amountByUnit[req.body.unit];

  res.send(await product.save());
}));

module.exports = router;
