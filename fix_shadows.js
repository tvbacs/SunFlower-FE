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
      const original = content;
      
      // Regex to match block of shadow props
      const shadowRegex = /shadowColor:\s*([^,]+),\s*shadowOffset:\s*(\{[^}]+\}),\s*shadowOpacity:\s*([^,]+),\s*shadowRadius:\s*([^,]+),\s*elevation:\s*([^,]+),?/g;
      
      content = content.replace(shadowRegex, (match, color, offset, opacity, radius, elevation) => {
        return `...Platform.select({ ios: { shadowColor: ${color}, shadowOffset: ${offset}, shadowOpacity: ${opacity}, shadowRadius: ${radius} }, default: { elevation: ${elevation}, shadowColor: ${color} } }),`;
      });

      // Another common order: shadowColor, shadowOpacity, shadowOffset, shadowRadius, padding, elevation
      // Let's just do a more generic replacement or leave the ones that don't match exactly.
      
      if (content !== original) {
        // Ensure Platform is imported
        if (!content.includes('import { Platform') && !content.includes(', Platform') && !content.includes('Platform,')) {
           content = content.replace(/import {([^}]+)} from 'react-native';/, 'import { $1, Platform } from \'react-native\';');
        }
        fs.writeFileSync(fullPath, content);
        console.log('Fixed:', fullPath);
      }
    }
  }
}

processDir(path.join(__dirname, 'src'));
