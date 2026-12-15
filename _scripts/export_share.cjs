// Build the static thumbnails from the same artwork the portfolio shows.
// Run on a workstation with Node + sharp. Usage:
// node _scripts/export_share.cjs _site assets/favicons /tmp/soupiir-social
// Replace _portfolio/packs/social.zip with the output's share/ directory (ZIP).
// Commit the icon outputs in assets/favicons alongside the new ZIP.
const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp');
const [site,icons,out]=process.argv.slice(2);
const work=JSON.parse(fs.readFileSync(path.join(site,'work.js'),'utf8').split('\n')[0].slice(11,-1));
fs.mkdirSync(path.join(out,'share'),{recursive:true});
const icon=name=>path.join(icons,name), output=name=>path.join(out,'share',name+'.jpg');
const glyph=fs.readFileSync(icon('favicon.svg'));
const png=size=>sharp(glyph,{density:1152}).resize(size,size).png({compressionLevel:9}).toBuffer();
async function make() {
 const sizes=[16,32,48,64];
 const bitmaps=await Promise.all(sizes.map(png));
 const head=Buffer.alloc(6+16*sizes.length);
 head.writeUInt16LE(1,2);head.writeUInt16LE(sizes.length,4);
 let offset=head.length;
 for(let i=0;i<bitmaps.length;i++){
  const n=6+i*16;head[n]=head[n+1]=sizes[i];
  head.writeUInt16LE(1,n+4);head.writeUInt16LE(32,n+6);
  head.writeUInt32LE(bitmaps[i].length,n+8);head.writeUInt32LE(offset,n+12);offset+=bitmaps[i].length;
  fs.writeFileSync(icon('favicon-'+sizes[i]+'.png'),bitmaps[i]);
 }
 fs.writeFileSync(icon('favicon.ico'),Buffer.concat([head,...bitmaps]));
 fs.writeFileSync(icon('favicon-96x96.png'),await png(96));
 fs.writeFileSync(icon('favicon.png'),await png(180));
 // The complete signature still fits comfortably at home-screen sizes.
 for(const size of [180,192,512]){
  const name=size===180?'apple-touch-icon.png':'web-app-manifest-'+size+'x'+size+'.png';
  await sharp(path.join(site,'mark.webp')).extract({left:130,top:130,width:508,height:508})
   .resize(size,size).png({compressionLevel:9}).toFile(icon(name));
 }
 const publish=async(name,pic)=>sharp(pic).resize(1200,630,{fit:'cover',position:'centre'}).toColourspace('srgb')
     .jpeg({quality:88,progressive:false,mozjpeg:true}).toFile(output(name));
 await publish('soupiir',icon('icon.jpeg'));
 for(const p of work)if(/^[a-z0-9-]+$/.test(p.url)&&/^grid\/[0-9]+\.webp$/.test(p.cover)){
    await publish(p.url,path.join(site,p.cover))
 }
}
make().catch(e=>{console.error(e);process.exit(1)});
