const fs = require('fs');
const path = 'c:\\Users\\Lenovo\\Products\\SunFlower\\FrontEnd\\sunflower\\src\\data\\grammarData.ts';

try {
    let text = fs.readFileSync(path, 'utf8');
    
    // Use a regex to match the broken part.
    // We include the string from Part 1 and the starting id of Part 2.
    // Note: the dash is a special character, we'll match any whitespace and the dash.
    const pattern = /'\[ Bạn sẽ điền nội dung Part 1 — bài 1 vào đây \]',\s*\{\s*id: 'toeic_part2',/;
    
    // The correct structure should close the inner lesson object, 
    // the lessons array, and the outer part object before starting the new one.
    const replacement = `'[ Bạn sẽ điền nội dung Part 1 — bài 1 vào đây ]',
      },
    ],
  },
  {
    id: 'toeic_part2',`;
      
    if (pattern.test(text)) {
        const newText = text.replace(pattern, replacement);
        fs.writeFileSync(path, newText, 'utf8');
        console.log('SUCCESS: Syntax error fixed.');
    } else {
        console.log('ERROR: Pattern not found in grammarData.ts.');
    }
} catch (e) {
    console.error('ERROR: ' + e.message);
}
