const express = require('express');
const router = express.Router();
const { oauthClient, SCOPES } = require('../controllers/googleAuth');
const User = require('../models/users');
const { encrypt } = require('../utils/crypto');
const { google } = require('googleapis');
const { default: axios } = require('axios');
const fs = require('fs');
const path = require('path');
const { sendTokenResponse } = require('../controllers/authController');


router.get('/google', (req, res) => {
  const url = oauthClient.generateAuthUrl({
    access_type: 'offline',
    prompt: 'consent',
    scope: SCOPES,
  });
  res.redirect(url);
});

router.get('/google/callback', async (req, res) => {
  try {
    

    // Check if code exists
    if (!req.query.code) {
      return res.status(400).send('Authorization code missing');
    }

    const { tokens } = await oauthClient.getToken(req.query.code);
   

    // Set credentials BEFORE making any API calls
    oauthClient.setCredentials(tokens);
    

    // Get user info from Google
    const oauth2 = google.oauth2({ version: 'v2', auth: oauthClient });
    const { data: userInfo } = await oauth2.userinfo.get();


    // Only encrypt refresh_token if it exists
    const updateData = {
      accessToken: encrypt(tokens.access_token),
    };

    if (tokens.refresh_token) {
      updateData.refreshToken = encrypt(tokens.refresh_token);
    }

    // Update or create user with Google tokens
    await User.findOneAndUpdate(
      { name: 'Suraj' },
      updateData,
      { upsert: true, new: true }
    );

    // Find or create admin user based on Google email
    let admin = await require('../models/Admin').findOne({ email: userInfo.email });
    
    if (!admin) {
      // Create new admin if doesn't exist
      admin = await require('../models/Admin').create({
        email: userInfo.email,
        password: Math.random().toString(36).slice(-8), // Random password for OAuth users
      });
    }

    // Generate JWT tokens for the admin
    const jwtToken = admin.getSignedJwtToken();
    

    // Redirect to frontend with tokens as URL parameters
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    const redirectUrl = `${frontendUrl}/admin?token=${jwtToken}`;
    
    
    res.redirect(redirectUrl);
    
  } catch (error) {
    console.error('OAuth Error:', error);
    
    // Redirect to frontend with error
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    res.redirect(`${frontendUrl}/login?error=${encodeURIComponent(error.message)}`);
  }
});

module.exports = router;
