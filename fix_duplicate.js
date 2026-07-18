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
    
    // Check if duplicate Platform
    const firstLine = "import { Platform } from 'react-native';\n";
    if (content.startsWith(firstLine) && content.indexOf('Platform', firstLine.length) !== -1 && content.indexOf('from \'react-native\'', firstLine.length) !== -1) {
      content = content.replace(firstLine, '');
      fs.writeFileSync(file, content);
      console.log('Removed duplicate in', file);
    }
  }
}
