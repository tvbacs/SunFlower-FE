const fs = require('fs');

const files = [
  'src/components/common/Button.tsx',
  'src/components/PostItem.tsx',
  'src/screens/grammar/GrammarPartDetailScreen.tsx',
  'src/screens/home/StatsScreen.tsx',
  'src/screens/learn/quiz/components/EditReminderModal.tsx',
  'src/screens/learn/quiz/QuizScreen.tsx',
  'src/screens/learn/FlaggedVocabListScreen.tsx',
  'src/screens/learn/ToeicPart2Screen.tsx'
];

for (const file of files) {
  if (fs.existsSync(file)) {
    let content = fs.readFileSync(file, 'utf8');
    
    // Fix the syntax error from previous script (e.g., `, Platform } from 'react-native';`)
    content = content.replace(/,\s*,\s*Platform\s*\}\s*from\s*'react-native';/g, ',\n  Platform\n} from \'react-native\';');
    content = content.replace(/\n,\s*Platform\s*\}\s*from\s*'react-native';/g, ',\n  Platform\n} from \'react-native\';');
    
    // Check if Platform is actually imported properly now
    if (!content.includes('Platform }') && !content.includes(', Platform') && !content.includes('import { Platform')) {
      // Just add it at the top
      content = "import { Platform } from 'react-native';\n" + content;
    }
    
    fs.writeFileSync(file, content);
    console.log('Fixed syntax in', file);
  }
}
