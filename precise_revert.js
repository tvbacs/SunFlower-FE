const fs = require('fs');
const path = require('path');

const logPath = 'c:/Users/Lenovo/Products/SunFlower/FrontEnd/sunflower/colors_log.txt';
const srcDir = 'c:/Users/Lenovo/Products/SunFlower/FrontEnd/sunflower/src';

const logContent = fs.readFileSync(logPath, 'utf8').split('\n').filter(Boolean);

let fileEdits = {};

// Find full paths first
function findFiles(dir) {
  const filePaths = {};
  function walk(d) {
    const list = fs.readdirSync(d);
    for (const file of list) {
      const full = path.join(d, file);
      if (fs.statSync(full).isDirectory()) walk(full);
      else if (full.endsWith('.tsx') || full.endsWith('.ts')) {
        filePaths[file] = full;
      }
    }
  }
  walk(dir);
  return filePaths;
}

const fileMap = findFiles(srcDir);

logContent.forEach(line => {
  const match = line.match(/^([^:]+):(\d+)\s*->\s*(.*)$/);
  if (match) {
    const filename = match[1];
    const lineNumber = parseInt(match[2], 10);
    
    if (fileMap[filename]) {
      if (!fileEdits[fileMap[filename]]) fileEdits[fileMap[filename]] = [];
      fileEdits[fileMap[filename]].push(lineNumber);
    }
  }
});

Object.keys(fileEdits).forEach(fullPath => {
  const linesToEdit = fileEdits[fullPath];
  const fileLines = fs.readFileSync(fullPath, 'utf8').split('\n');
  
  linesToEdit.forEach(ln => {
    const idx = ln - 1; // 0-indexed
    if (fileLines[idx]) {
      // Replace '#FFF' back to '#000' on this specific line
      fileLines[idx] = fileLines[idx].replace(/'#FFF'/g, "'#000'");
    }
  });
  
  fs.writeFileSync(fullPath, fileLines.join('\n'), 'utf8');
});

console.log('Reverted specific lines back to #000 successfully!');
