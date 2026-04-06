const { Project } = require('ts-morph');
const path = require('path');

const project = new Project();
project.addSourceFilesAtPaths("src/**/*.tsx");
project.addSourceFilesAtPaths("src/**/*.ts");

const files = project.getSourceFiles();

files.forEach(file => {
  if (file.getFilePath().includes('CustomText.tsx')) return;
  
  const imports = file.getImportDeclarations();
  let needCustomImport = false;
  let useText = false;
  let useTextInput = false;

  const rnImport = imports.find(imp => imp.getModuleSpecifierValue() === 'react-native');
  if (rnImport) {
    const namedImports = rnImport.getNamedImports();
    const textImport = namedImports.find(ni => ni.getName() === 'Text');
    const textInputImport = namedImports.find(ni => ni.getName() === 'TextInput');
    
    if (textImport) {
      textImport.remove();
      useText = true;
      needCustomImport = true;
    }
    
    if (textInputImport) {
      textInputImport.remove();
      useTextInput = true;
      needCustomImport = true;
    }

    if (rnImport.getNamedImports().length === 0 && !rnImport.getDefaultImport() && !rnImport.getNamespaceImport()) {
      rnImport.remove();
    }
  }

  if (needCustomImport) {
    const fileDir = path.dirname(file.getFilePath());
    // Get absolute path of target
    const targetAbsPath = path.resolve(process.cwd(), 'src/components/common/CustomText');
    // Relative path from file directory to target.
    let relativePath = path.relative(fileDir, targetAbsPath);
    relativePath = relativePath.replace(/\\/g, '/');
    if (!relativePath.startsWith('./') && !relativePath.startsWith('../')) {
      relativePath = './' + relativePath;
    }

    let namedStr = [];
    if (useText) namedStr.push('Text');
    if (useTextInput) namedStr.push('TextInput');

    // add import at top
    file.insertImportDeclaration(2, {
      namedImports: namedStr,
      moduleSpecifier: relativePath,
    });
  }
});

project.saveSync();
console.log('Done refactoring fonts');
