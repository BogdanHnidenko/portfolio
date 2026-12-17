// Готує альфа-маску вирізу з чорно-білої маски силуету: node make-mask.mjs photo-mask.png cut.png
// далі: cwebp -lossless -exact -m 6 cut.png -o photo-cutout-mask.webp
import fs from 'node:fs'; import zlib from 'node:zlib';
const [,,src,out]=process.argv;
const b=fs.readFileSync(src);let o=8,W,H,idat=[];
while(o<b.length){const n=b.readUInt32BE(o),t=b.toString('ascii',o+4,o+8),d=b.subarray(o+8,o+8+n);if(t==='IHDR'){W=d.readUInt32BE(0);H=d.readUInt32BE(4);if(d[8]!==8||d[9]!==0)throw Error('need gray8')}if(t==='IDAT')idat.push(d);o+=12+n}
const raw=zlib.inflateSync(Buffer.concat(idat)),g=new Uint8Array(W*H);
for(let y=0;y<H;y++){const f=raw[y*(W+1)];for(let x=0;x<W;x++){const a=x?g[y*W+x-1]:0,u=y?g[(y-1)*W+x]:0,c=x&&y?g[(y-1)*W+x-1]:0,p=a+u-c,pa=Math.abs(p-a),pb=Math.abs(p-u),pc=Math.abs(p-c);
g[y*W+x]=raw[y*(W+1)+1+x]+[0,a,u,(a+u)>>1,pa<=pb&&pa<=pc?a:pb<=pc?u:c][f]}}
// крайні 2 px вихідної маски мають темну облямівку: повторюємо сусідні
const cl=(v,m)=>Math.max(2,Math.min(m-3,v));
const S=4.2,R=13,k=[];for(let i=-R;i<=R;i++)k.push(Math.exp(-i*i/(2*S*S)));const sum=k.reduce((a,v)=>a+v);
const pass=(s,dx,dy)=>{const r=new Float32Array(W*H);for(let y=0;y<H;y++)for(let x=0;x<W;x++){let v=0;for(let i=-R;i<=R;i++)v+=k[i+R]*s[cl(y+dy*i,H)*W+cl(x+dx*i,W)];r[y*W+x]=v/sum}return r};
const bl=pass(pass(g,1,0),0,1);
const rows=Buffer.alloc(H*(W*4+1),255);
for(let y=0;y<H;y++){rows[y*(W*4+1)]=0;for(let x=0;x<W;x++){const t=Math.max(0,Math.min(1,(bl[y*W+x]/255-.3)/.62));rows[y*(W*4+1)+1+x*4+3]=Math.round(t*t*(3-2*t)*255)}}
const chunk=(t,d)=>{const h=Buffer.alloc(8);h.writeUInt32BE(d.length);h.write(t,4);const c=Buffer.alloc(4);c.writeUInt32BE(zlib.crc32(Buffer.concat([h.subarray(4),d])));return Buffer.concat([h,d,c])};
const ih=Buffer.alloc(13);ih.writeUInt32BE(W,0);ih.writeUInt32BE(H,4);ih[8]=8;ih[9]=6;
fs.writeFileSync(out,Buffer.concat([b.subarray(0,8),chunk('IHDR',ih),chunk('IDAT',zlib.deflateSync(rows,{level:9})),chunk('IEND',Buffer.alloc(0))]));
console.log(W,H);
