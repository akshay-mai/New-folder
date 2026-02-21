// const fs = require('fs');
const { Readable } = require('stream');
const { google } = require('googleapis');
const path = require('path');
const dotenv = require('dotenv');
const { decrypt } = require('../utils/crypto');
const User = require('../models/users');
// const { oauthClient } = require('../controllers/googleAuth');
dotenv.config();

const SCOPES = ['https://www.googleapis.com/auth/drive.file'];

function bufferToStream(buffer) {
  const stream = new Readable();
  stream.push(buffer);
  stream.push(null);
  return stream;
}
const auth = new google.auth.GoogleAuth({
  credentials: {
    type: process.env.TYPE,
    project_id: process.env.PROJECT_ID,
    private_key_id: process.env.PRIVATE_KEY_ID,
    private_key: process.env.PRIVATE_KEY?.replace(/\\n/g, '\n'),
    client_email: process.env.CLIENT_EMAIL,
    client_id: process.env.CLIENT_ID,
    auth_uri: process.env.AUTH_URI,
    token_uri: process.env.TOKEN_URI,
    auth_provider_x509_cert_url: process.env.AUTH_PROVIDER_X509_CERT_URL,
    client_x509_cert_url: process.env.CLIENT_X509_CERT_URL,
    universe_domain: process.env.UNIVERSE_DOMAIN
  },
  scopes: SCOPES,
});
const drive = google.drive({ version: 'v3', auth });
// console.log(drive.about.youtube())

async function uploadFileToDrive(file) {

//  console.log(oauthClient.credentials)
  const fileMetadata = {
    name: file.originalname,
    parents: ["1_n3_LcCxS1CiQGbppqNfxE6u_FocLMZX"],
  };

  const media = {
    mimeType: file.mimetype,
    body: fs.createReadStream(file.path),
  };

  const response = await drive.files.create({
    resource: fileMetadata,
    media: media,
    fields: 'id, name, webViewLink',
  });
const fileId = response.data.id;

  // Set file permission to anyone with the link
  await drive.permissions.create({
    fileId: fileId,
    requestBody: {
      role: 'reader',
      type: 'anyone',
    },
  });

  // Delete local file after upload
  fs.unlinkSync(file.path);

  return response.data;
}

async function listFolders() {
  const response = await drive.files.list({
   q: "mimeType='application/vnd.google-apps.folder' and sharedWithMe", 
      fields: 'files(id, name)',
      includeItemsFromAllDrives: true,
      supportsAllDrives: true,
    });

 
  return response.data.files;
} 
// old function that create file in local storage and then upload to drive and delete local file
// async function newFileUpload(file){
//  const user = await User.findOne({ name: 'Suraj' });
 
//    const oauthClient = new google.auth.OAuth2(
//     process.env.OAUTH_CLIENT_ID,
//     process.env.OAUTH_CLIENT_SECRET,
//     process.env.REDIRECT_URI
//   );

//   oauthClient.setCredentials({
//     refresh_token: decrypt(user.refreshToken),
//   });

//   const drive = google.drive({ version: 'v3', auth: oauthClient });

//   const res = await drive.files.create({
//     requestBody: { name: file.originalname },
//     media: {
//       mimeType: file.mimetype,
//       body: fs.createReadStream(file.path),
//     },
//     fields: 'id, webViewLink',
//   });

//   return res.data;

// }

async function newFileUpload(file) {

  const user = await User.findOne({ name: 'Suraj' });

  const oauthClient = new google.auth.OAuth2(
    process.env.OAUTH_CLIENT_ID,
    process.env.OAUTH_CLIENT_SECRET,
    process.env.REDIRECT_URI
  );

  oauthClient.setCredentials({
    refresh_token: decrypt(user.refreshToken),
  });

  const drive = google.drive({ version: 'v3', auth: oauthClient });

  const response = await drive.files.create({
    requestBody: {
      name: file.originalname,
      parents: ["1_n3_LcCxS1CiQGbppqNfxE6u_FocLMZX"]
    },
    media: {
      mimeType: file.mimetype,
      body: bufferToStream(file.buffer)
    },
    fields: 'id, webViewLink'
  });

  await drive.permissions.create({
    fileId: response.data.id,
    requestBody: {
      role: 'reader',
      type: 'anyone'
    }
  });

  return response.data;
}

module.exports = uploadFileToDrive;
// module.exports.listFolders = listFolders;
module.exports.newFileUpload = newFileUpload;
