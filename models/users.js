const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
 
  refreshToken: String, // encrypted
  accessToken: String,  // encrypted
  name: String,
});

module.exports = mongoose.model('User', userSchema);
