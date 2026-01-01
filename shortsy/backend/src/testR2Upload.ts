/**
 * Test script to verify Cloudflare R2 upload functionality
 * Run with: npx tsx src/testR2Upload.ts
 */

import { S3Client, PutObjectCommand, ListBucketsCommand } from '@aws-sdk/client-s3';
import dotenv from 'dotenv';
import * as fs from 'fs';
import * as path from 'path';

dotenv.config();

async function testR2Connection() {
  console.log('🧪 Testing Cloudflare R2 Connection...\n');

  // Check environment variables
  console.log('Environment Variables:');
  console.log(`R2_ACCOUNT_ID: ${process.env.R2_ACCOUNT_ID ? '✅ Set' : '❌ Missing'}`);
  console.log(`R2_ACCESS_KEY: ${process.env.R2_ACCESS_KEY ? '✅ Set' : '❌ Missing'}`);
  console.log(`R2_SECRET_KEY: ${process.env.R2_SECRET_KEY ? '✅ Set' : '❌ Missing'}`);
  console.log(`R2_BUCKET: ${process.env.R2_BUCKET || 'shortsy'}\n`);

  const r2Client = new S3Client({
    region: 'auto',
    endpoint: process.env.R2_ENDPOINT || `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: process.env.R2_ACCESS_KEY || '',
      secretAccessKey: process.env.R2_SECRET_KEY || ''
    }
  });

  try {
    // Test 1: List buckets
    console.log('Test 1: Listing buckets...');
    const listCommand = new ListBucketsCommand({});
    const listResult = await r2Client.send(listCommand);
    console.log(`✅ Connected! Found ${listResult.Buckets?.length || 0} buckets`);
    listResult.Buckets?.forEach(bucket => {
      console.log(`   - ${bucket.Name}`);
    });
    console.log();

    // Test 2: Upload a test file
    console.log('Test 2: Uploading test file...');
    const testContent = `Test upload at ${new Date().toISOString()}`;
    const testKey = `test/upload-${Date.now()}.txt`;
    
    const uploadCommand = new PutObjectCommand({
      Bucket: process.env.R2_BUCKET || 'shortsy',
      Key: testKey,
      Body: Buffer.from(testContent),
      ContentType: 'text/plain'
    });

    await r2Client.send(uploadCommand);
    
    const publicUrl = `https://pub-${process.env.R2_ACCOUNT_ID}.r2.dev/${testKey}`;
    console.log(`✅ File uploaded successfully!`);
    console.log(`   Key: ${testKey}`);
    console.log(`   URL: ${publicUrl}`);
    console.log();

    console.log('🎉 All tests passed! R2 is configured correctly.');

  } catch (error: any) {
    console.error('❌ Error:', error.message);
    console.error('\nTroubleshooting:');
    console.error('1. Verify your R2 credentials in .env file');
    console.error('2. Ensure the bucket exists in your Cloudflare R2 dashboard');
    console.error('3. Check that your R2 token has the correct permissions');
    process.exit(1);
  }
}

testR2Connection();

