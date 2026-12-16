const fs = require('fs');
const path = require('path');

function getAllFiles(dirPath, arrayOfFiles = []) {
  if (!fs.existsSync(dirPath)) return arrayOfFiles;
  const files = fs.readdirSync(dirPath);

  files.forEach(file => {
    const fullPath = path.join(dirPath, file);
    if (fs.statSync(fullPath).isDirectory()) {
      getAllFiles(fullPath, arrayOfFiles);
    } else if (file.endsWith('.ts')) {
      arrayOfFiles.push(fullPath);
    }
  });

  return arrayOfFiles;
}

const replacements = [
  // Auth guard references
  ["from '../auth/guards/jwt-auth.guard'", "from '../../core/auth/guards/jwt-auth.guard'"],
  ["from '../../auth/guards/jwt-auth.guard'", "from '../../../core/auth/guards/jwt-auth.guard'"],
  
  // Masters references
  ["from '../masters/masters.module'", "from '../../masters/masters/masters.module'"],
  ["from '../masters/services/masters.service'", "from '../../masters/masters/services/masters.service'"],
  
  // Finance references
  ["from '../finance/finance.module'", "from '../../finance/fees/finance.module'"],
  ["from '../finance/finance.service'", "from '../../finance/fees/finance.service'"],
  
  // Admissions references
  ["from '../admissions/admissions.module'", "from '../../admissions/admissions/admissions.module'"],
  ["from '../admissions/admissions.service'", "from '../../admissions/admissions/admissions.service'"],
  
  // Students references
  ["from '../students/students.module'", "from '../../admissions/students/students.module'"],
  ["from '../students/students.service'", "from '../../admissions/students/students.service'"],
  
  // Leads references
  ["from '../leads/leads.controller'", "from '../../crm/leads/leads.controller'"],
  ["from '../../../core/leads/leads.controller'", "from '../../crm/leads/leads.controller'"]
];

const srcDir = path.join(__dirname, '..', '..', 'backend', 'src');
const files = getAllFiles(srcDir);

let updatedCount = 0;
files.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');
  let original = content;

  replacements.forEach(([from, to]) => {
    content = content.split(from).join(to);
  });

  if (content !== original) {
    fs.writeFileSync(file, content, 'utf8');
    updatedCount++;
    console.log(`Updated backend file: ${path.relative(srcDir, file)}`);
  }
});

console.log(`Updated ${updatedCount} backend files.`);
