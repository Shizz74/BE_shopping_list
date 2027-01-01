const router = require('express').Router();
const mongoose = require('mongoose');
const listsSchema = require('../models/lists');
const { asyncHandler } = require('../middleware/errors');
const { checkNewId, findCreated, isOther, createOnce } = require('../middleware/create-once');


//Create a new list
router.post('/list', checkNewId, asyncHandler(async (req, res) => {
    const { _id } = req.body;
    const created = await findCreated(listsSchema, _id);
    if (created) return res.send(created);

    const listExist = await listsSchema.findOne({ name: req.body.name });
    if (isOther(listExist, _id)) return res.status(400).send('list_exist');

    //Create list
    res.send(await createOnce(listsSchema, _id, { name: req.body.name }));
}))

//Get all lists
router.get('/lists', asyncHandler(async (req, res) => {
    //"Find" with empty parametr (object) return all record
    res.send(await listsSchema.find({}));
}))

//Get specific list
router.get('/list/:id', asyncHandler(async (req, res) => {
    res.send(await listsSchema.findById(req.params.id));
}))

//Delete specific list
router.delete('/list/:id', asyncHandler(async (req, res) => {
    res.send(await listsSchema.findByIdAndDelete(req.params.id));
    //Add error when e.g element doesn't exist
}))

//Edit specific list
router.put('/list/update/:id', asyncHandler(async (req, res) => {
    const list = await listsSchema.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!list) return res.status(404).send('list_not_found');

    res.send(list);
}))

//Replace all products on the list
//One update, so the list is never left empty when something fails
router.put('/list/add-product/:id', asyncHandler(async (req, res) => {
    if (!Array.isArray(req.body)) return res.status(400).send('invalid_data');

    const result = await listsSchema.updateOne({_id: req.params.id}, {
        $set: {
            products: req.body
        }
    });
    if (result.matchedCount === 0) return res.status(404).send('list_not_found');

    res.send(result);
}))

//Save only changed products, so two people can edit the same list
//Body: { upsert: Product[], remove: string[] }, sending it twice gives the same result
router.patch('/list/:id/products', asyncHandler(async (req, res) => {
    const { upsert = [], remove = [] } = req.body;
    const isId = (id) => typeof id === 'string' && mongoose.isValidObjectId(id);

    const isValid = Array.isArray(upsert) && Array.isArray(remove)
        && upsert.every((product) => product && isId(product._id))
        && remove.every(isId);
    if (!isValid) return res.status(400).send('invalid_data');

    const _id = req.params.id;
    const operations = upsert.flatMap((product) => [
        //Update the product if it is already on the list...
        { updateOne: {
            filter: { _id, 'products._id': product._id },
            update: { $set: { 'products.$': product } }
        } },
        //...or add it if it is not
        { updateOne: {
            filter: { _id, 'products._id': { $ne: product._id } },
            update: { $push: { products: product } }
        } }
    ]);

    if (remove.length > 0) {
        operations.push({ updateOne: {
            filter: { _id },
            update: { $pull: { products: { _id: { $in: remove } } } }
        } });
    }

    if (operations.length > 0) await listsSchema.bulkWrite(operations);

    const list = await listsSchema.findById(_id);
    if (!list) return res.status(404).send('list_not_found');

    res.send(list);
}))


module.exports = router;