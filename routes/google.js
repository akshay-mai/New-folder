const express = require('express');
const multer = require('multer');
const path = require('path');
const File = require('../models/Pdf');
const uploadFileToDrive = require('../controllers/drive');
const { authorize, listFiles, uploadFile } = require('../controllers/testDrive');

const router = express.Router();

// Multer setup for local temp storage
const storage = multer.memoryStorage();

const upload = multer({
  storage: storage,
  fileFilter: (req, file, cb) => {
   
    if (file.mimetype === 'application/pdf') cb(null, true);
    else cb(new Error('Only PDF files allowed!'));
  },
});

// Upload endpoint  old one which create file in local storage and then upload to drive and delete local file
// router.post('/upload', upload.single('file'), async (req, res) => {
  
//   try {
//     // console.log("req",JSON.stringify(req.body.file))
//     // console.log("req.file===",{file:req.file})
//     const { title, description } = req.body;
//     const file = req.file;
//     console.log("file===>",{file})

//     const driveFile = await uploadFileToDrive(file);

//     const newFile = await File.create({
//       title,
//       description,
//       filePath: driveFile.webViewLink,
//       fileName: driveFile.name,
//     });

//     res.status(200).json(newFile);
//   } catch (err) {
//     console.log(err)
//     res.status(500).json({ message: err.message });
//   }
// });

// new upload 
router.post('/upload', upload.single('file'), async (req, res) => {
  try {

    const { title, description } = req.body;
    const file = req.file;

    if (!file) {
      return res.status(400).json({ message: "PDF missing" });
    }

    const driveFile = await uploadFileToDrive.newFileUpload(file);

    const newFile = await File.create({
      title,
      description,
      filePath: driveFile.webViewLink,
      fileName: file.originalname,
    });

    res.status(200).json(newFile);

  } catch (err) {
    console.log(err);
    res.status(500).json({ message: err.message });
  }
});
// router.post('/upload', upload.single('file'), async (req, res) => {
  
//   try {
//     const auth= await authorize();
    
//     const { title, description } = req.body;
//     const file = req.file;
  
//     const driveFile = await uploadFileToDrive.newFileUpload(file);
//      const newFile = await File.create({
//       title,
//       description,
//       filePath: driveFile.webViewLink,
//       fileName: file.originalname,
//     });

// //     res.status(200).json(newFile);
//     res.status(200).json(newFile);
//   } catch (err) {
//     console.log(err)
//     res.status(500).json({ message: err.message });
//   }
// });
// router.get('/folders', async (req, res) => {
//   try {
//     const response =  await uploadFileToDrive.listFolders();
// console.log({response})
//     const folders = response.data.files.map(f => ({
//       id: f.id,
//       name: f.name,
//     }));

//     res.json({ folders });
//   } catch (error) {
//     console.error(error);
//     res.status(500).json({ error: 'Failed to fetch folders' });
//   }
// });
router.get('/folders', async (req, res) => {
  try{
    const auth = await authorize();
    const folder = listFiles(auth);
    res.json(folder);

  }catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch folders' });
  }
});
module.exports = router;
