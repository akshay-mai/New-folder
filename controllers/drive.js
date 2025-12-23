const fs = require('fs');
const { google } = require('googleapis');
const path = require('path');
const dotenv = require('dotenv');
const { decrypt } = require('../utils/crypto');
const User = require('../models/users');
// const { oauthClient } = require('../controllers/googleAuth');
dotenv.config();

const SCOPES = ['https://www.googleapis.com/auth/drive.file'];
console.log("process.env.CLIENT_ID",process.env.CLIENT_ID)
console.log("process.env.CLIENT_EMAIL",process.env.CLIENT_EMAIL)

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
    parents: ["17rctO_tVEK14-ueS_YnzLsHzMyAO9Hlk"],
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

    console.log('Folders shared with service account:', response.data.files);
  return response.data.files;
} 
async function newFileUpload(file){
 const user = await User.findOne({ name: 'Suraj' });
 console.log({user});
   const oauthClient = new google.auth.OAuth2(
    process.env.OAUTH_CLIENT_ID,
    process.env.OAUTH_CLIENT_SECRET,
    process.env.REDIRECT_URI
  );

  oauthClient.setCredentials({
    refresh_token: decrypt(user.refreshToken),
  });

  const drive = google.drive({ version: 'v3', auth: oauthClient });

  const res = await drive.files.create({
    requestBody: { name: file.originalname },
    media: {
      mimeType: file.mimetype,
      body: fs.createReadStream(file.path),
    },
    fields: 'id, webViewLink',
  });

  return res.data;

}

module.exports = uploadFileToDrive;
// module.exports.listFolders = listFolders;
module.exports.newFileUpload = newFileUpload;
