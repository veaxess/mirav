import {execFileSync} from 'node:child_process'
import {existsSync,mkdirSync,readdirSync,rmSync,writeFileSync,chmodSync} from 'node:fs'
import {randomBytes} from 'node:crypto'
import {join,resolve} from 'node:path'

const sdk=process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT
if(!sdk || !process.env.JAVA_HOME) throw Error('Set ANDROID_HOME (SDK 35) and JAVA_HOME (JDK 17). See mobile/README.md.')
const tools=join(sdk,'build-tools','35.0.0')
const platform=join(sdk,'platforms','android-35','android.jar')
const jdk=join(process.env.JAVA_HOME,'bin')
const run=(exe,...args)=>execFileSync(exe,args,{stdio:'inherit'})
const java=(name,...args)=>run(join(jdk,'java'),'-jar',join(tools,'lib',name+'.jar'),...args)
const aapt=(...args)=>run(join(tools,'aapt2'),...args)
const dir='build/android'
const apk='build/Mirav.apk'
rmSync(dir,{recursive:true,force:true})
mkdirSync(dir+'/classes',{recursive:true})
aapt('compile','--dir','android/res','-o',dir+'/res.zip')
aapt('link','-I',platform,'--manifest','android/AndroidManifest.xml','-A','dist','-o',dir+'/base.apk',dir+'/res.zip')
run(join(jdk,'javac'),'--release','8','-classpath',platform,'-d',dir+'/classes','android/MainActivity.java')
const classes=dir+'/classes/studio/mirav/mobile'
run(join(jdk,'java'),'-cp',join(tools,'lib','d8.jar'),'com.android.tools.r8.D8',
  '--min-api','26','--lib',platform,'--output',dir,...readdirSync(classes).map(name=>join(classes,name)))
run(join(jdk,'jar'),'uf',dir+'/base.apk','-C',dir,'classes.dex')
run(join(tools,'zipalign'),'-f','4',dir+'/base.apk',dir+'/aligned.apk')

// Keep a single local signing identity across updates. Never put credentials in argv or source control.
const key='.signing/mirav.p12', password='.signing/password'
if(!existsSync('.signing')){
  mkdirSync('.signing',{mode:0o700})
  writeFileSync(password,randomBytes(32).toString('hex'),{mode:0o600,flag:'wx'})
  run(join(jdk,'keytool'),'-genkeypair','-keystore',key,'-storetype','PKCS12','-storepass:file',password,
    '-alias','mirav','-keyalg','RSA','-keysize','3072','-validity','10000','-dname','CN=Mirav Mobile')
  chmodSync(key,0o600)
}
java('apksigner','sign','--ks',key,'--ks-pass','file:'+password,'--out',apk,dir+'/aligned.apk')
java('apksigner','verify','--verbose',apk)
console.log('Android package:',resolve(apk))
