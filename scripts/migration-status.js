const path = require("path");
const db = require("../config/db");
const fs = require('fs');

const checkStatus = () => {
    const files = fs.readdirSync(path.join(__dirname, '../migrations'))
        .filter(f => f.endsWith('.js') && f !== 'index.js')
        .sort()

    const ran = db.prepare('SELECT name FROM _migrations').all()
        .map(row => row.name);

    console.log('Migration Status ' + '='.repeat(40));

    files.forEach(file => {
        const status = ran.includes(file) ? 'ran' : 'pending';
        console.log(`${status} -> ${file}`);
    }),

    console.log('='.repeat(40));
    console.log(`Total: ${ran.length} ran, ${files.length - ran.length} pending\n`);


    const migrations = db.prepare('SELECT * FROM _migrations').all();
    console.log(migrations);
}


checkStatus();