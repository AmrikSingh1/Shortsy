import { uploadToR2 } from './src/services/r2';
import * as fs from 'fs';

async function testR2Live() {
  try {
    console.log('🧪 Testing R2 with current running configuration...');
    
    const testFilePath = '/tmp/r2-live-test.txt';
    const testContent = 'Testing live R2 configuration - ' + new Date().toISOString();
    fs.writeFileSync(testFilePath, testContent);
    
    console.log(`📄 Created test file: ${testFilePath}`);
    
    const result = await uploadToR2(
      testFilePath,
      `test/live-test-${Date.now()}.txt`,
      'text/plain'
    );
    
    console.log('✅ ✅ ✅ SUCCESS! R2 is working!');
    console.log(`📍 Public URL: ${result.url}`);
    
  } catch (error: any) {
    console.error('❌ ❌ ❌ R2 FAILED:', error.message);
    console.error('Stack:', error.stack);
    process.exit(1);
  }
}

testR2Live();
