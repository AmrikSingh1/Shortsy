import { uploadToFirebase } from './src/services/storage';
import { initializeFirebase } from './src/services/firestore';
import * as fs from 'fs';

async function testFirebaseStorage() {
  // Initialize Firebase first
  initializeFirebase();
  try {
    console.log('🧪 Testing Firebase Storage upload...');
    
    const testFilePath = '/tmp/firebase-test.txt';
    const testContent = 'Firebase Storage test - no more R2 headaches!';
    fs.writeFileSync(testFilePath, testContent);
    
    console.log(`📄 Created test file: ${testFilePath}`);
    
    const result = await uploadToFirebase(
      testFilePath,
      `test/firebase-test-${Date.now()}.txt`,
      'text/plain'
    );
    
    console.log('\n🎉🎉🎉 SUCCESS! Firebase Storage working! 🎉🎉🎉\n');
    console.log(`📍 Public URL: ${result.url}`);
    
  } catch (error: any) {
    console.error('\n❌❌❌ Firebase Storage test failed:', error.message);
    console.error('Full error:', error);
    process.exit(1);
  }
}

testFirebaseStorage();
