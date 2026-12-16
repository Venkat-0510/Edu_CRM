const fs = require('fs');
const path = require('path');

function getAllFiles(dirPath, arrayOfFiles = []) {
  const files = fs.readdirSync(dirPath);

  files.forEach(file => {
    const fullPath = path.join(dirPath, file);
    if (fs.statSync(fullPath).isDirectory()) {
      getAllFiles(fullPath, arrayOfFiles);
    } else if (file.endsWith('.ts') || file.endsWith('.tsx')) {
      arrayOfFiles.push(fullPath);
    }
  });

  return arrayOfFiles;
}

const replacements = [
  ['@/components/auth', '@/modules/auth/components'],
  ['@/components/dashboard', '@/modules/dashboard/components'],
  ['@/components/leads', '@/modules/leads/components'],
  ['@/components/lead-entry', '@/modules/leads/lead-entry'],
  ['@/components/counseling', '@/modules/counselor/components'],
  ['@/components/followups', '@/modules/followups/components'],
  ['@/components/admissions', '@/modules/admissions/components'],
  ['@/components/students', '@/modules/students/components'],
  ['@/components/finance', '@/modules/finance/components'],
  ['@/components/whatsapp', '@/modules/communication/components'],
  ['@/components/reports', '@/modules/reports/components'],
  ['@/components/users', '@/modules/users/components'],
  ['@/components/branches', '@/modules/users/branches'],
  ['@/components/roles', '@/modules/permissions/roles'],
  ['@/components/admin', '@/modules/permissions/admin'],
  ['@/components/settings', '@/modules/settings/components'],
  ['@/components/masters', '@/modules/masters/components'],
  ['@/components/crafzio-admin', '@/modules/crafzio-admin/components']
];

const srcDir = path.join(__dirname, '..', '..', 'frontend', 'src');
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
  }
});

console.log(`Updated ${updatedCount} files.`);
