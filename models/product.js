const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  name: {
    type: String,
  },
  categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'categories'
  },
  unit: {
    type: String,
  },
  amount: {
    type: Number,
  },
  amountToBuy: {
    type: Number,
  },
  active: {
    type: Boolean,
    default: true,
  },
  //Shared by everyone, favourites come first when adding to a list
  favourite: {
    type: Boolean,
    default: false,
  },
  date: {
    type: Date,
    default: Date.now
},
});

// here we choose collection name and a schema
module.exports = mongoose.model('products', productSchema);