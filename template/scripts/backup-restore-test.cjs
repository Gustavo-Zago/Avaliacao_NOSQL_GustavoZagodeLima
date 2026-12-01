require('dotenv').config();

const fs = require('node:fs');
const path = require('node:path');
const { MongoClient } = require('mongodb');
const { EJSON } = require('bson');

const sourceUri = process.env.MONGODB_URI;
if (!sourceUri) {
  throw new Error('Configure MONGODB_URI no arquivo .env.');
}

const sourceDatabaseName = 'avaliacao_nosql_dsm';
const restoreDatabaseName = 'avaliacao_nosql_dsm_restore';
const targetUri = sourceUri.replace(
  new RegExp(`/${sourceDatabaseName}(?=\\?|$)`),
  `/${restoreDatabaseName}`,
);
if (targetUri === sourceUri) {
  throw new Error(`MONGODB_URI deve apontar para ${sourceDatabaseName}.`);
}

const backupPath = path.resolve(__dirname, '..', 'backup', `${sourceDatabaseName}.ejson`);
const collectionNames = ['categories', 'products'];

async function main() {
  const sourceClient = new MongoClient(sourceUri);
  const targetClient = new MongoClient(targetUri);

  try {
    await sourceClient.connect();
    const sourceDb = sourceClient.db(sourceDatabaseName);
    const backup = { database: sourceDatabaseName, collections: [] };

    for (const name of collectionNames) {
      const collection = sourceDb.collection(name);
      const [documents, indexes] = await Promise.all([
        collection.find({}).toArray(),
        collection.listIndexes().toArray(),
      ]);
      backup.collections.push({ name, documents, indexes });
    }

    fs.mkdirSync(path.dirname(backupPath), { recursive: true });
    fs.writeFileSync(backupPath, EJSON.stringify(backup, { relaxed: false }), 'utf8');
    console.log(`Backup criado: ${backupPath}`);
    for (const collection of backup.collections) {
      console.log(`${collection.name}: ${collection.documents.length} documentos`);
    }

    await targetClient.connect();
    const targetDb = targetClient.db(restoreDatabaseName);
    const existingCollections = await targetDb.listCollections().toArray();
    if (existingCollections.length > 0) {
      throw new Error(
        `O banco ${restoreDatabaseName} já contém coleções; restauração cancelada para preservar os dados.`,
      );
    }

    const restoredBackup = EJSON.parse(fs.readFileSync(backupPath, 'utf8'));
    for (const collectionBackup of restoredBackup.collections) {
      const targetCollection = await targetDb.createCollection(collectionBackup.name);
      if (collectionBackup.documents.length > 0) {
        await targetCollection.insertMany(collectionBackup.documents);
      }

      for (const index of collectionBackup.indexes) {
        if (index.name === '_id_') continue;
        const options = { name: index.name };
        for (const [key, value] of Object.entries(index)) {
          if (!['v', 'key', 'ns', 'name'].includes(key)) options[key] = value;
        }
        await targetCollection.createIndex(index.key, options);
      }
    }

    console.log(`Restauração confirmada em ${restoreDatabaseName}:`);
    for (const name of collectionNames) {
      const count = await targetDb.collection(name).countDocuments({});
      console.log(`${name}: ${count} documentos`);
    }
  } finally {
    await Promise.all([sourceClient.close(), targetClient.close()]);
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
