const router = require('express').Router();
const mongoose = require('mongoose');
const categorySchema = require('../models/category');
const listsSchema = require('../models/lists');
const productSchema = require('../models/product');
const { asyncHandler } = require('../middleware/errors');
const { checkNewId, findCreated, isOther, createOnce } = require('../middleware/create-once');


//Create a new category
router.post('/category', checkNewId, asyncHandler(async (req, res) => {
    const { _id } = req.body;
    const created = await findCreated(categorySchema, _id);
    if (created) return res.send(created);

    const categoryExist = await categorySchema.findOne({ name: req.body.name });
    if (isOther(categoryExist, _id)) return res.status(400).send('category_exist');

    const colorExist = await categorySchema.findOne({ color: req.body.color });
    if (isOther(colorExist, _id)) return res.status(400).send('color_exist');

    //Create category
    res.send(await createOnce(categorySchema, _id, {
        name: req.body.name,
        color: req.body.color
    }));
}))

//Get all categries
router.get('/category', asyncHandler(async (req, res) => {
    //"Find" with empty parametr (object) return all record
    res.send(await categorySchema.find({}));
}))

//Get specific category
router.get('/category/:id', asyncHandler(async (req, res) => {
    res.send(await categorySchema.findById(req.params.id));
}))

//Products keep their category on the lists too, as a copy
const moveProducts = async (_id, target) => {
    await listsSchema.updateMany(
        { 'products.categoryId._id': _id },
        { $set: { 'products.$[moved].categoryId': target.toObject() } },
        { arrayFilters: [{ 'moved.categoryId._id': _id }] }
    );
    await productSchema.updateMany({ categoryId: _id }, { $set: { categoryId: target._id } });
};

//Delete specific category
//A category with products needs ?moveTo=<id of another category>, which takes them over
//Sending it again is safe: the category is deleted last
router.delete('/category/:id', asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { moveTo } = req.query;
    const isId = (value) => typeof value === 'string' && mongoose.isValidObjectId(value);
    if (!isId(id) || (moveTo !== undefined && !isId(moveTo))) return res.status(400).send('invalid_data');

    const _id = new mongoose.Types.ObjectId(id);
    if (moveTo !== undefined) {
        const target = await categorySchema.findById(moveTo);
        if (!target) return res.status(404).send('category_not_found');
        if (target._id.equals(_id)) return res.status(400).send('invalid_data');
        await moveProducts(_id, target);
    }

    if (await productSchema.exists({ categoryId: _id })) return res.status(409).send('category_in_use');
    res.send(await categorySchema.findByIdAndDelete(_id));
}))

//Edit specific category
router.put('/category/update/:id', asyncHandler(async (req, res) => {
    const category = await categorySchema.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!category) return res.status(404).send('category_not_found');

    res.send(category);
}))

module.exports = router;
