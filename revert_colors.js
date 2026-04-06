const fs = require('fs');
const path = require('path');

const targetDir = 'c:/Users/Lenovo/Products/SunFlower/FrontEnd/sunflower/src';

let replacedFiles = [];

function walk(dir) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const full = path.join(dir, file);
    if (fs.statSync(full).isDirectory()) walk(full);
    else if (full.endsWith('.tsx') || full.endsWith('.ts')) {
      let text = fs.readFileSync(full, 'utf8');
      if (text.includes('color: Colors.white')) {
        text = text.replace(/color:\s*Colors\.white/g, "color: '#FFF'");
        fs.writeFileSync(full, text, 'utf8');
        replacedFiles.push(file);
      }
    }
  }
}

walk(targetDir);
console.log('Modified files:', replacedFiles);
