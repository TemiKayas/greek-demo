/**
 * Script to inspect tsvector and tsquery functions for a specific chunk
 * Run with: npx tsx scripts/inspect-tsvector.ts
 */

import dotenv from 'dotenv';
import { resolve } from 'path';
// Load .env.local file from project root (Next.js convention)
dotenv.config({ path: resolve(process.cwd(), '.env.local') });

import { db } from '../lib/db';

const CHUNK_ID = 'child_cmkh9okmp00081ily816y8ool_4';
const QUERY = 'What was the average reduction in height when going from the Paleolithic era to the Neolithic Paleolithic era to the Neolithic era in Greece?';

async function inspectTsvector() {
  console.log('🔍 Inspecting tsvector and tsquery functions\n');
  console.log(`Chunk ID: ${CHUNK_ID}`);
  console.log(`Query: "${QUERY}"\n`);
  console.log('─'.repeat(80));

  try {
    // Step 1: Get the content_tsv for the chunk
    console.log('\n📄 Step 1: Retrieving content_tsv for chunk...\n');
    
    const chunkData = await db.$queryRaw<Array<{
      id: string;
      content: string;
      content_tsv: string;
      "chunkIndex": number;
      "fileName": string;
    }>>`
      SELECT
        fc.id,
        fc.content,
        fc.content_tsv::text as content_tsv,
        fc."chunkIndex",
        cf."fileName"
      FROM "FileChunk" fc
      JOIN "ClassFile" cf ON fc."fileId" = cf.id
      WHERE fc.id = ${CHUNK_ID}
    `;

    if (chunkData.length === 0) {
      console.log('❌ Chunk not found!');
      return;
    }

    const chunk = chunkData[0];
    console.log(`✅ Found chunk:`);
    console.log(`   ID: ${chunk.id}`);
    console.log(`   File: ${chunk.fileName}`);
    console.log(`   Chunk Index: ${chunk.chunkIndex}`);
    console.log(`   Content length: ${chunk.content.length} characters`);
    console.log(`   Content_tsv length: ${chunk.content_tsv?.length || 0} characters\n`);

    // Step 2: Show the content_tsv
    console.log('📋 Content_tsv (tsvector):');
    console.log('─'.repeat(80));
    if (chunk.content_tsv) {
      console.log(chunk.content_tsv);
    } else {
      console.log('⚠️  content_tsv is NULL - the index may not be populated');
    }
    console.log('─'.repeat(80));

    // Step 3: Show websearch_to_tsquery output
    console.log('\n🔍 Step 2: websearch_to_tsquery output\n');
    
    const tsqueryResult = await db.$queryRaw<Array<{
      tsquery_output: string;
    }>>`
      SELECT websearch_to_tsquery('english', ${QUERY})::text as tsquery_output
    `;

    const tsqueryOutput = tsqueryResult[0]?.tsquery_output || '';
    console.log(`Input query: "${QUERY}"`);
    console.log(`Output tsquery: ${tsqueryOutput}\n`);
    console.log('Explanation:');
    console.log('  websearch_to_tsquery converts the query text into a tsquery object');
    console.log('  that can be used to search against tsvector columns.\n');

    // Step 4: Check if the tsquery matches the content_tsv
    console.log('🔍 Step 3: Checking if tsquery matches content_tsv\n');
    
    const matchResult = await db.$queryRaw<Array<{
      matches: boolean;
    }>>`
      SELECT
        fc.content_tsv @@ to_tsquery('english', array_to_string(tsvector_to_array(to_tsvector('english', ${QUERY})), ' | ')) 
        AS matches
        FROM "FileChunk" fc
        WHERE fc.id = ${CHUNK_ID};

    `;

    const matches = matchResult[0]?.matches || false;
    console.log(`Does the query match this chunk? ${matches ? '✅ YES' : '❌ NO'}\n`);

    // Step 5: Calculate ts_rank_cd score
    console.log('📊 Step 4: ts_rank_cd score calculation\n');
    
    const rankResult = await db.$queryRaw<Array<{
      rank_score: number;
      content_tsv: string;
      tsquery: string;
    }>>`
      SELECT
        ts_rank_cd(fc.content_tsv, to_tsquery('english', array_to_string(tsvector_to_array(to_tsvector('english', ${QUERY})), ' | '))) as rank_score,
        fc.content_tsv::text as content_tsv,
        to_tsquery('english', array_to_string(tsvector_to_array(to_tsvector('english', ${QUERY})), ' | '))::text as tsquery
      FROM "FileChunk" fc
      WHERE fc.id = ${CHUNK_ID}
    `;

    const rankData = rankResult[0];
    if (rankData) {
      console.log('Inputs:');
      console.log(`  content_tsv: ${rankData.content_tsv.substring(0, 200)}${rankData.content_tsv.length > 200 ? '...' : ''}`);
      console.log(`  tsquery: ${rankData.tsquery}`);
      console.log(`\nOutput:`);
      console.log(`  ts_rank_cd score: ${rankData.rank_score}`);
      console.log(`\nExplanation:`);
      console.log('  ts_rank_cd calculates a relevance score (0.0 to 1.0)');
      console.log('  based on how well the tsquery matches the tsvector.');
      console.log('  Higher scores indicate better matches.\n');
    } else {
      console.log('⚠️  Could not calculate rank score');
    }

    // Step 6: Show a sample of the actual content
    console.log('📝 Step 5: Sample of chunk content\n');
    console.log('─'.repeat(80));
    const contentPreview = chunk.content.length > 500 
      ? chunk.content.substring(0, 500) + '...' 
      : chunk.content;
    console.log(contentPreview);
    console.log('─'.repeat(80));

    // Step 7: Show detailed breakdown
    console.log('\n📊 Summary:\n');
    console.log(`Chunk ID: ${CHUNK_ID}`);
    console.log(`Query: "${QUERY}"`);
    console.log(`Content length: ${chunk.content.length} chars`);
    console.log(`Content_tsv: ${chunk.content_tsv ? 'Present' : 'NULL'}`);
    console.log(`tsquery: ${tsqueryOutput}`);
    console.log(`Matches: ${matches ? 'Yes' : 'No'}`);
    console.log(`Rank score: ${rankData?.rank_score?.toFixed(6) || 'N/A'}`);

  } catch (error) {
    console.error('❌ Error inspecting tsvector:', error);
    if (error instanceof Error) {
      console.error('   Message:', error.message);
      console.error('   Stack:', error.stack);
    }
    process.exit(1);
  } finally {
    await db.$disconnect();
  }
}

inspectTsvector();

