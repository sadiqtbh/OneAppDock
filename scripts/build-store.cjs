const {build,Platform}=require('electron-builder');
for(const key of ['STORE_IDENTITY_NAME','STORE_PUBLISHER','STORE_PUBLISHER_DISPLAY_NAME'])if(!process.env[key])throw new Error('Set '+key+' to the exact Partner Center Product identity value. No placeholder package will be generated.');
const rawPub = process.env.STORE_PUBLISHER.trim();
const publisher = rawPub.toUpperCase().startsWith('CN=') ? rawPub : `CN=${rawPub}`;
build({
  targets:Platform.WINDOWS.createTarget('appx'),
  config:{
    appx:{
      identityName:process.env.STORE_IDENTITY_NAME.trim(),
      publisher:publisher,
      publisherDisplayName:process.env.STORE_PUBLISHER_DISPLAY_NAME.trim(),
      displayName:'OneAppDock',
      applicationId:'OneAppDock',
      backgroundColor:'transparent',
      showNameOnTiles:false,
      capabilities:[
        'runFullTrust',
        'microphone',
        'webcam'
      ]
    },
    directories:{output:'release-store'}
  }
}).catch(e=>{console.error(e);process.exit(1)});
