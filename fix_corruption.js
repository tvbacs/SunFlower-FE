const fs = require('fs');
const path = 'c:\\Users\\Lenovo\\Products\\SunFlower\\FrontEnd\\sunflower\\src\\data\\grammarData.ts';

try {
    const content = fs.readFileSync(path, 'utf8');
    const lines = content.split(/\r?\n/);
    
    // The user reports line 256 is the error.
    // Index 255 (0-indexed).
    console.log('Line 256 (Index 255): ' + (lines[255] ? lines[255].substring(0, 50) : 'MISSING'));
    console.log('Around lines:');
    for (let i = 250; i < 265; i++) {
        if (lines[i] !== undefined) console.log(`${i+1}: ${lines[i]}`);
    }

    // Attempt to locate and remove the corrupted lines.
    // Based on the error, the corruption starts at line 256.
    // We look for the block starting with something like "ch trả lời" or similar 
    // and ending with "phủ định."
    
    // We hunt for the corrupted chunk.
    let startIndex = -1;
    let endIndex = -1;
    
    for (let i = 0; i < lines.length; i++) {
        // The error shows 'ch trả lời' at line 256.
        if (lines[i].includes('ch trả lời: Chọn 1 trong 2') && !lines[i].includes('`') && !lines[i].includes("'")) {
             startIndex = i;
             // Find where the corrupted block ends. 
             // It seems to be a list of rules that ends with "dạng phủ định."
             for (let j = i; j < lines.length; j++) {
                 if (lines[j].includes('dạng phủ định.')) {
                     endIndex = j;
                     break;
                 }
                 // Safety break if we hit a known good structure
                 if (lines[j].trim() === '},' || lines[j].trim() === '{') {
                    // Maybe it ended earlier?
                 }
             }
             if (startIndex !== -1 && endIndex !== -1) break;
        }
    }
    
    if (startIndex !== -1 && endIndex !== -1) {
        console.log(`FOUND CORRUTION: Lines ${startIndex + 1} to ${endIndex + 1}`);
        const newLines = [...lines.slice(0, startIndex), ...lines.slice(endIndex + 1)];
        fs.writeFileSync(path, newLines.join('\n'), 'utf8');
        console.log('SUCCESS: Corruption removed.');
    } else {
        console.log('ERROR: Could not isolate corrupted range.');
    }
} catch (e) {
    console.error('ERROR: ' + e.message);
}
