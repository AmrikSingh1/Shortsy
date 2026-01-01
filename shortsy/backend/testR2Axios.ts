import { uploadToR2 } from './src/services/r2';
import * as fs from 'fs';

async function testR2Axios() {
  try {
    console.log('🧪 Testing R2 with AXIOS (NO AWS SDK)...');
    
    const testFilePath = '/tmp/r2-axios-test.txt';
    const testContent = 'AXIOS HTTP upload - bypassing AWS SDK completely!';
    fs.writeFileSync(testFilePath, testContent);
    
    console.log(`📄 Created test file: ${testFilePath}`);
    
    const result = await uploadToR2(
      testFilePath,
      `test/axios-test-${Date.now()}.txt`,
      'text/plain'
    );
    
    console.log('\n🎉🎉🎉 SUCCESS! AXIOS R2 upload working! 🎉🎉🎉\n');
    console.log(`📍 Public URL: ${result.url}`);
    
  } catch (error: any) {
    console.error('\n❌❌❌ AXIOS R2 test failed:', error.message);
    console.error('Full error:', error);
    process.exit(1);
  }
}

testR2Axios();
