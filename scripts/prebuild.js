import fs from 'fs';
import path from 'path';

const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');

if (!fs.existsSync(configPath)) {
  console.log('firebase-applet-config.json not found. Creating a dummy file for build...');
  fs.writeFileSync(configPath, JSON.stringify({
    apiKey: "",
    authDomain: "",
    projectId: "",
    storageBucket: "",
    messagingSenderId: "",
    appId: "",
    firestoreDatabaseId: "",
    measurementId: "",
    oAuthClientId: "",
    recaptchaSiteKey: ""
  }, null, 2));
} else {
  console.log('firebase-applet-config.json exists.');
}
