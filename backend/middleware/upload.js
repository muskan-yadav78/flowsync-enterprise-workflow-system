const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Dynamic disk storage setup
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const docType = req.body.document_type || 'Photo';
    let folder = 'uploads';

    // Map doc types to required folders
    if (docType === 'Aadhaar') folder = 'uploads/aadhaar';
    else if (docType === 'PAN') folder = 'uploads/pan';
    else if (docType === 'Salary Slip') folder = 'uploads/salary';
    else if (docType === 'Bank Statement') folder = 'uploads/bank_statement';
    else if (docType === 'Photo') folder = 'uploads/photo';

    const dirPath = path.resolve(__dirname, '..', folder);
    
    // Ensure directories are created
    if (!fs.existsSync(dirPath)) {
      fs.mkdirSync(dirPath, { recursive: true });
    }
    
    cb(null, dirPath);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    cb(null, `${file.fieldname}-${uniqueSuffix}${ext}`);
  }
});

// File filter validator
const fileFilter = (req, file, cb) => {
  const allowedExtensions = ['.pdf', '.jpg', '.jpeg', '.png'];
  const ext = path.extname(file.originalname).toLowerCase();
  
  if (allowedExtensions.includes(ext)) {
    cb(null, true);
  } else {
    cb(new Error('Only JPEG, PNG, and PDF files are allowed!'), false);
  }
};

const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB limit
  fileFilter: fileFilter
});

module.exports = upload;
