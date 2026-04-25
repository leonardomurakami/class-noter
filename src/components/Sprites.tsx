import fs from 'fs';
import path from 'path';

export default function Sprites() {
  const filePath = path.join(process.cwd(), 'public', 'sprites.svg');
  let svgContent = '';
  try {
    svgContent = fs.readFileSync(filePath, 'utf8');
  } catch (error) {
    console.warn("Could not read sprites.svg, ignoring.");
  }
  
  return (
    <div 
      id="cp-icon-sprites" 
      style={{ display: 'none' }} 
      dangerouslySetInnerHTML={{ __html: svgContent }} 
    />
  );
}
