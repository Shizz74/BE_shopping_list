//The app can choose the id of a new record, so sending it again (e.g. after the
//connection was lost) returns the saved record instead of creating a second one

const checkNewId = (req, res, next) => {
  const { _id } = req.body;
  const isValid = _id === undefined || (typeof _id === "string" && /^[0-9a-f]{24}$/i.test(_id));
  if (!isValid) return res.status(400).send("invalid_data");

  next();
};

const findCreated = async (model, _id) => (_id ? model.findById(_id) : null);

//True when the record found by name or color is not the one being created
const isOther = (record, _id) => !!record && record.id !== _id?.toLowerCase();

const createOnce = async (model, _id, data) => {
  try {
    return await model.create(_id ? { _id, ...data } : data);
  } catch (err) {
    //The same request sent twice at once: the other one was first
    const created = err.code === 11000 ? await findCreated(model, _id) : null;
    if (!created) throw err;
    return created;
  }
};

module.exports = { checkNewId, findCreated, isOther, createOnce };
