const fs = require('fs');
const path = require('path');

function processDir(dir) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    if (fs.statSync(fullPath).isDirectory()) {
      processDir(fullPath);
    } else if (fullPath.endsWith('.tsx') || fullPath.endsWith('.ts')) {
      let content = fs.readFileSync(fullPath, 'utf8');
      
      // The broken pattern is: default: { elevation: (digits or spaces)\n  }, shadowColor: (something) } }),
      // We want to extract the `\n  }` and move it OUTSIDE the `Platform.select(...)`
      
      const brokenRegex = /default:\s*\{\s*elevation:\s*([^}\n]+)\s*\n\s*\}\s*,\s*shadowColor:\s*([^}]+)\s*\}\s*\}\)\s*,/g;
      
      let modified = false;
      content = content.replace(brokenRegex, (match, elev, color) => {
        modified = true;
        return `default: { elevation: ${elev.trim()}, shadowColor: ${color.trim()} } }),\n  }`;
      });
      
      if (modified) {
        fs.writeFileSync(fullPath, content);
        console.log('Fixed broken elevation in', fullPath);
      }
    }
  }
}

processDir(path.join(__dirname, 'src'));
