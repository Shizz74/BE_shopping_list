const router = require('express').Router();
const categorySchema = require('../models/category');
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

//Delete specific category
router.delete('/category/:id', asyncHandler(async (req, res) => {
    res.send(await categorySchema.findByIdAndDelete(req.params.id));
    //Add error when e.g element doesn't exist
}))

//Edit specific category
router.put('/category/update/:id', asyncHandler(async (req, res) => {
    const category = await categorySchema.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!category) return res.status(404).send('category_not_found');

    res.send(category);
}))

module.exports = router;
