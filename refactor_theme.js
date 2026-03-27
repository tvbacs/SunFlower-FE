const fs = require('fs');
const path = require('path');

const targetDir = 'c:/Users/Lenovo/Products/SunFlower/FrontEnd/sunflower/src';

function processFile(filePath) {
  let content = fs.readFileSync(filePath, 'utf8');
  if (!content.includes('import { Colors } from')) return;

  // Xóa import Colors gốc
  content = content.replace(/import \{ Colors \} from '.*\/colors'.*\r?\n/g, '');

  let requiresStylesRefactor = content.includes('const styles = StyleSheet.create({');

  // Sửa StyleSheet.create -> const getStyles = (Colors: any) => StyleSheet.create
  if (requiresStylesRefactor) {
    content = content.replace('const styles = StyleSheet.create({', 'const getStyles = (Colors: any) => StyleSheet.create({');
  }

  // Lấy relative con đường đến ThemeContext
  const relativePath = path.relative(path.dirname(filePath), path.join(targetDir, 'contexts/ThemeContext')).replace(/\\/g, '/');
  
  // Chèn import useTheme
  const importMatch = content.match(/^import .* from '.*';\r?\n/gm);
  if (importMatch) {
    const lastImport = importMatch[importMatch.length - 1];
    content = content.replace(lastImport, lastImport + `import { useTheme } from '${relativePath.startsWith('.') ? relativePath : './' + relativePath}';\n`);
  } else {
    content = `import { useTheme } from '${relativePath.startsWith('.') ? relativePath : './' + relativePath}';\n` + content;
  }

  // Inject hook vào tất cả các component/function
  const functionRegex = /(export (?:const|default function|function) \w+\s*(?:=\s*)?\(.*?\)\s*(?::\s*any\s*)?=>?\s*\{)/g;
  
  content = content.replace(functionRegex, (match) => {
    let injection = `\n  const { Colors } = useTheme();\n`;
    if (requiresStylesRefactor) {
      injection += `  const styles = React.useMemo(() => getStyles(Colors), [Colors]);\n`;
    }
    return match + injection;
  });

  fs.writeFileSync(filePath, content);
  console.log('Processed', filePath);
}

function walkSync(currentDirPath) {
  fs.readdirSync(currentDirPath).forEach((name) => {
    const filePath = path.join(currentDirPath, name);
    const stat = fs.statSync(filePath);
    if (stat.isFile() && filePath.endsWith('.tsx') && !filePath.includes('ThemeContext')) {
      processFile(filePath);
    } else if (stat.isDirectory()) {
      walkSync(filePath);
    }
  });
}

walkSync(targetDir);
