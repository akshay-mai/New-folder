const { google } = require('googleapis');

exports.oauthClient = new google.auth.OAuth2(
  process.env.OAUTH_CLIENT_ID,
  process.env.OAUTH_CLIENT_SECRET,
  process.env.REDIRECT_URI
);

exports.SCOPES = ['https://www.googleapis.com/auth/drive.file','https://www.googleapis.com/auth/userinfo.profile','https://www.googleapis.com/auth/userinfo.email'];
