import * as THREE from 'three';

const CHUNK_SIZE = 40;
const CHUNK_RADIUS = 2;
const SEGMENTS = 20;
const BLOCK_SIZE = CHUNK_SIZE / SEGMENTS;
const BLOCK_BASE_Y = -10;
const mat = (color, roughness=0.9, metalness=0) => new THREE.MeshStandardMaterial({color, roughness, metalness, flatShading:true});
function makePbrSet(base,palette,seed=1,grassEdge=false){
  const size=32, canvas=document.createElement('canvas');canvas.width=size;canvas.height=size;
  const ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;ctx.fillStyle=base;ctx.fillRect(0,0,size,size);
  let state=seed>>>0;const rand=()=>{state=(state*1664525+1013904223)>>>0;return state/4294967296;};
  for(let i=0;i<118;i++){ctx.fillStyle=palette[Math.floor(rand()*palette.length)];const x=Math.floor(rand()*16)*2,y=Math.floor(rand()*16)*2;ctx.fillRect(x,y,2+(rand()>.82?2:0),2);}
  if(grassEdge){ctx.fillStyle='#579b43';ctx.fillRect(0,0,32,7);for(let i=0;i<18;i++){ctx.fillStyle=palette[Math.floor(rand()*palette.length)];ctx.fillRect(Math.floor(rand()*16)*2,6,2,2);}}
  const image=ctx.getImageData(0,0,size,size), height=new Float32Array(size*size);
  for(let i=0;i<height.length;i++)height[i]=(image.data[i*4]*.299+image.data[i*4+1]*.587+image.data[i*4+2]*.114)/255;
  const normalCanvas=document.createElement('canvas');normalCanvas.width=normalCanvas.height=size;const nctx=normalCanvas.getContext('2d'),normal=nctx.createImageData(size,size);
  const roughCanvas=document.createElement('canvas');roughCanvas.width=roughCanvas.height=size;const rctx=roughCanvas.getContext('2d'),rough=rctx.createImageData(size,size);
  const aoCanvas=document.createElement('canvas');aoCanvas.width=aoCanvas.height=size;const actx=aoCanvas.getContext('2d'),ao=actx.createImageData(size,size);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){const i=y*size+x,l=height[y*size+((x+size-1)%size)],rr=height[y*size+((x+1)%size)],u=height[((y+size-1)%size)*size+x],d=height[((y+1)%size)*size+x];let nx=(l-rr)*1.8,ny=(u-d)*1.8,nz=1,len=Math.hypot(nx,ny,nz);const k=i*4;normal.data[k]=(nx/len*.5+.5)*255;normal.data[k+1]=(ny/len*.5+.5)*255;normal.data[k+2]=(nz/len*.5+.5)*255;normal.data[k+3]=255;const variation=(rand()-.5)*22;rough.data[k]=rough.data[k+1]=rough.data[k+2]=Math.max(0,Math.min(255,218+variation));rough.data[k+3]=255;const shade=224+Math.max(-18,Math.min(18,(height[i]-.5)*30));ao.data[k]=ao.data[k+1]=ao.data[k+2]=shade;ao.data[k+3]=255;}
  nctx.putImageData(normal,0,0);rctx.putImageData(rough,0,0);actx.putImageData(ao,0,0);
  const tex=(source,color=false)=>{const t=new THREE.CanvasTexture(source);if(color)t.colorSpace=THREE.SRGBColorSpace;t.magFilter=THREE.NearestFilter;t.minFilter=THREE.NearestMipmapNearestFilter;t.generateMipmaps=true;t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;};
  return {map:tex(canvas,true),normalMap:tex(normalCanvas),roughnessMap:tex(roughCanvas),aoMap:tex(aoCanvas)};
}
const textures={
 grassTop:makePbrSet('#4d873d',['#5f9d49','#3d7838','#72a94d','#477f39'],11),
 grassSide:makePbrSet('#805638',['#6d482f','#95623d','#785033','#a06a43'],17,true),
 dirt:makePbrSet('#805638',['#6d482f','#95623d','#785033','#a06a43','#65452f'],23),
 stone:makePbrSet('#777c7b',['#666d70','#8b9090','#5d6668','#9a9d98','#727779'],31),
 wood:makePbrSet('#76503a',['#563a2d','#986746','#6b4935','#b07a50'],41),
 leaves:makePbrSet('#34785a',['#285d4a','#4d9165','#397d55','#236044'],53)
};
const textured=(set,roughness=.92,metalness=0)=>new THREE.MeshStandardMaterial({ ...set,roughness,metalness,flatShading:true,aoMapIntensity:.72,normalScale:new THREE.Vector2(.55,.55) });
function ensureUv2(geometry){const uv=geometry.getAttribute('uv');if(uv&&!geometry.getAttribute('uv2'))geometry.setAttribute('uv2',uv.clone());return geometry;}

// Shared resource assets are created once and reused by every streamed chunk.
// Keeping this registry at module scope avoids rebuilding geometry per chunk.
const shared={
  trunk:new THREE.CylinderGeometry(.43,.58,2,7,2),
  trunkMat:textured(textures.wood,.94),
  canopy:new THREE.IcosahedronGeometry(1,1),
  leafMats:[
    new THREE.MeshStandardMaterial({...textures.leaves,color:0xffffff,roughness:.96,flatShading:true}),
    new THREE.MeshStandardMaterial({...textures.leaves,color:0xc6df9a,roughness:.96,flatShading:true}),
    new THREE.MeshStandardMaterial({...textures.leaves,color:0x83b985,roughness:.96,flatShading:true})
  ],
  rock:new THREE.DodecahedronGeometry(1,0),
  rockMats:[
    textured(textures.stone,.98),
    new THREE.MeshStandardMaterial({...textures.stone,color:0xb8c1c0,roughness:.98,flatShading:true}),
    new THREE.MeshStandardMaterial({...textures.stone,color:0x858f91,roughness:.98,flatShading:true})
  ],
  crystal:new THREE.OctahedronGeometry(1,0),
  crystalMat:new THREE.MeshStandardMaterial({color:0x8de9d4,emissive:0x236d63,emissiveIntensity:.45,metalness:.32,roughness:.24,flatShading:true}),
  crystalPurple:new THREE.MeshStandardMaterial({color:0xb49aff,emissive:0x5635a0,emissiveIntensity:.72,metalness:.38,roughness:.2,flatShading:true})
};

function hash(x,z,seed=0){const v=Math.sin(x*127.1+z*311.7+seed*74.7)*43758.5453;return v-Math.floor(v);}
function smoothNoise(x,z){
  const ix=Math.floor(x), iz=Math.floor(z), fx=x-ix, fz=z-iz;
  const sx=fx*fx*(3-2*fx), sz=fz*fz*(3-2*fz);
  const a=hash(ix,iz), b=hash(ix+1,iz), c=hash(ix,iz+1), d=hash(ix+1,iz+1);
  return THREE.MathUtils.lerp(THREE.MathUtils.lerp(a,b,sx),THREE.MathUtils.lerp(c,d,sx),sz);
}
function rawTerrainHeight(x,z){
  const d=Math.hypot(x,z);
  const broad=(smoothNoise(x*.018,z*.018)-.5)*15;
  const mid=(smoothNoise(x*.052+40,z*.052-20)-.5)*4.2;
  const detail=(smoothNoise(x*.16-17,z*.16+31)-.5)*1.35;
  const ridge=Math.max(0,Math.sin(x*.035+smoothNoise(x*.012,z*.012)*2)*Math.cos(z*.04))*3.1;
  const spawnBlend=THREE.MathUtils.smoothstep(d,7,20);
  return .55+(broad+mid+detail+ridge)*spawnBlend;
}

// A deterministic, shared height field makes the erosion result identical
// whichever streamed chunk asks for a terrain column first. A 4-unit sample
// grid is interpolated onto the 2-unit voxel grid.
const EROSION_GRID_SIZE = 128;
const EROSION_GRID_STEP = 4;
const EROSION_GRID_ORIGIN = -256;
let erodedHeightMap = null;

function sampleGridHeight(field,x,z){
  const gx=(x-EROSION_GRID_ORIGIN)/EROSION_GRID_STEP;
  const gz=(z-EROSION_GRID_ORIGIN)/EROSION_GRID_STEP;
  const x0=Math.floor(gx),z0=Math.floor(gz);
  const fx=gx-x0,fz=gz-z0;
  const i=z0*EROSION_GRID_SIZE+x0;
  const a=THREE.MathUtils.lerp(field[i],field[i+1],fx);
  const b=THREE.MathUtils.lerp(field[i+EROSION_GRID_SIZE],field[i+EROSION_GRID_SIZE+1],fx);
  return THREE.MathUtils.lerp(a,b,fz);
}

function addGridSediment(field,x,z,amount){
  const x0=Math.floor(x),z0=Math.floor(z),fx=x-x0,fz=z-z0;
  const i=z0*EROSION_GRID_SIZE+x0;
  field[i]+=amount*(1-fx)*(1-fz);
  field[i+1]+=amount*fx*(1-fz);
  field[i+EROSION_GRID_SIZE]+=amount*(1-fx)*fz;
  field[i+EROSION_GRID_SIZE+1]+=amount*fx*fz;
}

let sampledHeight=0,sampledGradientX=0,sampledGradientZ=0;
function sampleGridHeightAndGradient(field,x,z){
  const x0=Math.floor(x),z0=Math.floor(z),fx=x-x0,fz=z-z0;
  const i=z0*EROSION_GRID_SIZE+x0;
  const h00=field[i],h10=field[i+1],h01=field[i+EROSION_GRID_SIZE],h11=field[i+EROSION_GRID_SIZE+1];
  const hx=THREE.MathUtils.lerp(h10-h00,h11-h01,fz);
  const hz=THREE.MathUtils.lerp(h01-h00,h11-h10,fx);
  sampledHeight=THREE.MathUtils.lerp(THREE.MathUtils.lerp(h00,h10,fx),THREE.MathUtils.lerp(h01,h11,fx),fz);
  sampledGradientX=hx; sampledGradientZ=hz;
}

function buildHydraulicErosionMap(){
  const size=EROSION_GRID_SIZE;
  const field=new Float32Array(size*size);
  for(let z=0;z<size;z++) for(let x=0;x<size;x++){
    field[z*size+x]=rawTerrainHeight(EROSION_GRID_ORIGIN+x*EROSION_GRID_STEP,EROSION_GRID_ORIGIN+z*EROSION_GRID_STEP);
  }

  // Deterministic water droplets follow the steepest downhill direction.
  // They erode steep slopes, transport sediment, and deposit it as flow slows.
  const dropletCount=3200, maxLifetime=34;
  for(let n=0;n<dropletCount;n++){
    let seed=(n+1)*0x9e3779b1>>>0;
    const random=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return (seed>>>0)/4294967296;};
    let x=5+random()*(size-10),z=5+random()*(size-10);
    let dirX=0,dirZ=0,speed=1,water=1,sediment=0;
    const worldX=()=>EROSION_GRID_ORIGIN+x*EROSION_GRID_STEP;
    const worldZ=()=>EROSION_GRID_ORIGIN+z*EROSION_GRID_STEP;
    if(Math.hypot(worldX(),worldZ())<18) continue;
    for(let step=0;step<maxLifetime;step++){
      if(x<2||z<2||x>=size-3||z>=size-3||Math.hypot(worldX(),worldZ())<11) break;
      sampleGridHeightAndGradient(field,x,z);
      const height=sampledHeight,gradX=sampledGradientX,gradZ=sampledGradientZ;
      dirX=dirX*.28-gradX*.72;dirZ=dirZ*.28-gradZ*.72;
      const len=Math.hypot(dirX,dirZ);
      if(len<1e-5){const a=random()*Math.PI*2;dirX=Math.cos(a);dirZ=Math.sin(a);}else{dirX/=len;dirZ/=len;}
      const nx=x+dirX,nz=z+dirZ;
      if(nx<2||nz<2||nx>=size-3||nz>=size-3) break;
      sampleGridHeightAndGradient(field,nx,nz);
      const delta=sampledHeight-height;
      const capacity=Math.max(-delta*speed*water*3.0,.045);
      let change=0;
      if(sediment>capacity||delta>0){
        change=delta>0?Math.min(delta,sediment):(sediment-capacity)*.28;
        change=Math.max(0,change);
        sediment-=change;
      }else{
        change=Math.min((capacity-sediment)*.28,-delta,.22);
        change=Math.max(0,change);
        sediment+=change;
        change=-change;
      }
      if(change!==0)addGridSediment(field,x,z,change);
      speed=Math.sqrt(Math.max(.01,speed*speed-delta*3.8));
      water*=.975;
      x=nx;z=nz;
      if(water<.035)break;
    }
  }
  return field;
}

export function terrainHeight(x,z){
  const base=rawTerrainHeight(x,z);
  if(!erodedHeightMap)erodedHeightMap=buildHydraulicErosionMap();
  const gx=(x-EROSION_GRID_ORIGIN)/EROSION_GRID_STEP;
  const gz=(z-EROSION_GRID_ORIGIN)/EROSION_GRID_STEP;
  const x0=Math.floor(gx),z0=Math.floor(gz);
  if(x0<1||z0<1||x0>=EROSION_GRID_SIZE-2||z0>=EROSION_GRID_SIZE-2)
    return Math.floor(base/BLOCK_SIZE)*BLOCK_SIZE;
  const distanceToEdge=Math.min(x0,z0,EROSION_GRID_SIZE-2-x0,EROSION_GRID_SIZE-2-z0);
  const edgeBlend=THREE.MathUtils.smoothstep(distanceToEdge,2,10);
  const eroded=sampleGridHeight(erodedHeightMap,x,z);
  const height=THREE.MathUtils.lerp(base,eroded,edgeBlend);
  return Math.floor(height/BLOCK_SIZE)*BLOCK_SIZE;
}
function createTerrainChunk(cx,cz){
  const group=new THREE.Group();
  const blockGeo=ensureUv2(new THREE.BoxGeometry(BLOCK_SIZE,BLOCK_SIZE,BLOCK_SIZE));
  const grassSide=textured(textures.grassSide),grassTop=textured(textures.grassTop),dirtFace=textured(textures.dirt),stoneFace=textured(textures.stone);
  // BoxGeometry face groups: +X, -X, +Y, -Y, +Z, -Z.
  blockGeo.clearGroups();for(let face=0;face<6;face++)blockGeo.addGroup(face*6,6,0);
  const grassGeo=blockGeo.clone();grassGeo.clearGroups();[0,0,1,2,0,0].forEach((m,i)=>grassGeo.addGroup(i*6,6,m));
  const grassMats=[grassSide,grassTop,dirtFace];
  const mats={grass:grassMats,dirt:dirtFace,stone:stoneFace};
  const columns={grass:[],dirt:[],stone:[]};
  const dummy=new THREE.Object3D();
  const heights=Array.from({length:SEGMENTS+2},(_,z)=>Array.from({length:SEGMENTS+2},(_,x)=>{
    const wx=cx*CHUNK_SIZE+(x-.5)*BLOCK_SIZE,wz=cz*CHUNK_SIZE+(z-.5)*BLOCK_SIZE;
    return Math.max(0,Math.floor((terrainHeight(wx,wz)-BLOCK_BASE_Y)/BLOCK_SIZE));
  }));
  for(let z=1;z<=SEGMENTS;z++)for(let x=1;x<=SEGMENTS;x++){
    const topIndex=heights[z][x],wx=cx*CHUNK_SIZE+(x-.5)*BLOCK_SIZE,wz=cz*CHUNK_SIZE+(z-.5)*BLOCK_SIZE;
    for(let level=0;level<topIndex;level++){
      const exposed=level===topIndex-1||heights[z][x-1]<=level||heights[z][x+1]<=level||heights[z-1][x]<=level||heights[z+1][x]<=level;
      if(!exposed)continue;
      const y=BLOCK_BASE_Y+(level+.5)*BLOCK_SIZE;
      const type=level===topIndex-1?'grass':level>=topIndex-3?'dirt':'stone';
      columns[type].push([wx,y,wz]);
    }
  }
  for(const type of ['stone','dirt','grass']){
    const items=columns[type];if(!items.length)continue;
    const geometry=type==='grass'?grassGeo:blockGeo;
    const mesh=new THREE.InstancedMesh(geometry,mats[type],items.length);mesh.name='Voxel_'+type;
    for(let i=0;i<items.length;i++){dummy.position.set(items[i][0],items[i][1],items[i][2]);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);}
    mesh.instanceMatrix.needsUpdate=true;mesh.castShadow=false;mesh.receiveShadow=false;mesh.frustumCulled=true;group.add(mesh);
  }
  return group;
}
function makeInstances(parent,geometry,material,items,resourceType=null){
  if(!items.length)return;
  const mesh=new THREE.InstancedMesh(geometry,material,items.length); const o=new THREE.Object3D();
  items.forEach((p,i)=>{o.position.set(p.x,p.y,p.z);o.rotation.set(p.rx||0,p.ry||0,p.rz||0);o.scale.set(p.sx||1,p.sy||1,p.sz||1);o.updateMatrix();mesh.setMatrixAt(i,o.matrix);if(p.color)mesh.setColorAt(i,new THREE.Color(p.color));});
  mesh.instanceMatrix.needsUpdate=true;mesh.castShadow=true;mesh.receiveShadow=true;if(resourceType)mesh.userData.resourceType=resourceType;parent.add(mesh);return mesh;
}
function buildChunk(cx,cz){
  const group=new THREE.Group();group.position.set(cx*CHUNK_SIZE,0,cz*CHUNK_SIZE);group.name=`TerrainChunk_${cx}_${cz}`;
  const terrain=createTerrainChunk(cx,cz);terrain.position.set(0,0,0);group.add(terrain);
  const trunks=[],crowns=[[],[],[]],rocks=[[],[],[]],crystals=[];
  for(let i=0;i<22;i++){
    const lx=2+hash(cx*31+i,cz*17+i,2)*(CHUNK_SIZE-4),lz=2+hash(cx*13+i,cz*29+i,4)*(CHUNK_SIZE-4);
    const wx=cx*CHUNK_SIZE+lx,wz=cz*CHUNK_SIZE+lz,d=Math.hypot(wx,wz);
    if(d<12 || hash(cx+i,cz-i,8)<.28) continue;
    const y=terrainHeight(wx,wz), scale=.75+hash(i,cx+cz,6)*.7;
    trunks.push({x:lx,y:y+1.25*scale,z:lz,sx:scale,sy:scale,sz:scale,ry:hash(i,cx,9)*Math.PI*2});
    crowns[(i+1)%3].push({x:lx,y:y+3.1*scale,z:lz,sx:1.05*scale,sy:1.1*scale,sz:1.05*scale,ry:hash(i,cz,7)*Math.PI*2});
  }
  for(let i=0;i<13;i++){
    const lx=hash(i,cx,14)*(CHUNK_SIZE-3)+1.5,lz=hash(i,cz,18)*(CHUNK_SIZE-3)+1.5;
    const wx=cx*CHUNK_SIZE+lx,wz=cz*CHUNK_SIZE+lz;if(Math.hypot(wx,wz)<10)continue;
    const y=terrainHeight(wx,wz),s=.65+hash(i,cx+cz,22)*1.1;
    rocks[i%3].push({x:lx,y:y+s*.42,z:lz,sx:s*1.35,sy:s*.8,sz:s,ry:hash(i,cz,27)*3});
    if(i%5===0) crystals.push({x:lx+.2,y:y+s+0.65,z:lz,sx:.35,sy:1.1,sz:.35,rz:.16,ry:hash(i,cx,30)});
  }
  makeInstances(group,shared.trunk,shared.trunkMat,trunks,'wood');
  // Crown batches use the three foliage palettes for natural colour variation.
  for(let i=0;i<3;i++)makeInstances(group,shared.canopy,shared.leafMats[i],crowns[i]);
  for(let i=0;i<3;i++)makeInstances(group,shared.rock,shared.rockMats[i],rocks[i],'stone');
  makeInstances(group,shared.crystal,shared.crystalMat,crystals,'aether');
  return group;
}

export function createWorld(scene){
  const root=new THREE.Group();root.name='Riftfall_StreamedWorld';scene.add(root);
  scene.background=new THREE.Color('#a8cbd1');scene.fog=new THREE.FogExp2('#a8cbd1',.0028);
  const hemi=new THREE.HemisphereLight(0xdff6ff,0x465c48,1.55);root.add(hemi);
  const sun=new THREE.DirectionalLight(0xffe5bd,2.45);sun.position.set(-70,110,55);sun.castShadow=true;
  sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-48;sun.shadow.camera.right=48;sun.shadow.camera.top=48;sun.shadow.camera.bottom=-48;sun.shadow.camera.near=1;sun.shadow.camera.far=220;sun.shadow.bias=-.00018;sun.shadow.normalBias=.025;root.add(sun);
  const fill=new THREE.DirectionalLight(0x8fc9e5,.62);fill.position.set(60,28,-55);root.add(fill);
  // Atmospheric sky dome and distant sun provide a clean horizon without a heavy post-process stack.
  const sky=new THREE.Mesh(new THREE.SphereGeometry(900,24,16),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,vertexShader:'varying vec3 vWorld; void main(){vec4 w=modelMatrix*vec4(position,1.0);vWorld=w.xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',fragmentShader:'varying vec3 vWorld; void main(){float h=normalize(vWorld).y;vec3 low=vec3(0.72,0.84,0.83);vec3 high=vec3(0.12,0.34,0.48);float t=smoothstep(-0.12,0.82,h);gl_FragColor=vec4(mix(low,high,t),1.0);}' }));root.add(sky);
  const sunDisc=new THREE.Mesh(new THREE.SphereGeometry(8,20,14),new THREE.MeshBasicMaterial({color:0xffe5bd}));sunDisc.position.set(-260,210,-420);root.add(sunDisc);
  // Deep water plane under the terrain; opaque material avoids sorting artefacts and ghost trails.
  const water=new THREE.Mesh(new THREE.PlaneGeometry(2400,2400),mat('#397f91',.32,.08));water.rotation.x=-Math.PI/2;water.position.y=-7;root.add(water);
  // A distinct central arrival platform anchors the procedural wilderness.
  const pad=new THREE.Group();pad.position.y=.66;root.add(pad);
  const padBase=new THREE.Mesh(new THREE.CylinderGeometry(7.2,8,1.15,8),mat('#263f49',.58,.25));padBase.position.y=-.22;padBase.castShadow=true;padBase.receiveShadow=true;pad.add(padBase);
  const padTop=new THREE.Mesh(new THREE.CylinderGeometry(6.65,6.65,.16,8),mat('#71948b',.42,.12));padTop.position.y=.39;padTop.receiveShadow=true;pad.add(padTop);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(5.8,.13,8,48),new THREE.MeshStandardMaterial({color:'#78e3cf',emissive:'#1c8e83',emissiveIntensity:.55,metalness:.55,roughness:.28}));ring.rotation.x=Math.PI/2;ring.position.y=.5;pad.add(ring);
  const pylons=[];for(let i=0;i<8;i++){const a=i*Math.PI/4;pylons.push({x:Math.cos(a)*6.5,y:.95,z:Math.sin(a)*6.5,sx:.42,sy:2.6,sz:.42,ry:a});}
  makeInstances(pad,new THREE.BoxGeometry(1,1,1),mat('#5d7d80',.45,.25),pylons);
  const centerCrystal=new THREE.Mesh(new THREE.OctahedronGeometry(1.55,1),shared.crystalPurple);centerCrystal.position.set(0,2.65,0);centerCrystal.castShadow=true;pad.add(centerCrystal);
  const moteCount=180,coords=new Float32Array(moteCount*3);for(let i=0;i<moteCount;i++){coords[i*3]=(hash(i,2)-.5)*150;coords[i*3+1]=2+hash(i,3)*28;coords[i*3+2]=(hash(i,4)-.5)*150;}
  const moteGeo=new THREE.BufferGeometry();moteGeo.setAttribute('position',new THREE.BufferAttribute(coords,3));const motes=new THREE.Points(moteGeo,new THREE.PointsMaterial({color:'#d7fff0',size:.09,transparent:true,opacity:.32,depthWrite:false}));root.add(motes);
  const chunks=new Map();let lastCx=Infinity,lastCz=Infinity;let pendingChunks=[];
  function addChunk(cx,cz){const key=`${cx},${cz}`;if(chunks.has(key))return;const chunk=buildChunk(cx,cz);chunks.set(key,chunk);root.add(chunk);}
  function streamAround(position){const cx=Math.floor(position.x/CHUNK_SIZE),cz=Math.floor(position.z/CHUNK_SIZE);if(cx===lastCx&&cz===lastCz)return;lastCx=cx;lastCz=cz;
    // Keep the player's current chunk available immediately; queue the surrounding
    // terrain so low-memory phones never freeze while all 25 chunks are constructed.
    addChunk(cx,cz);
    const wanted=[];
    for(let z=cz-CHUNK_RADIUS;z<=cz+CHUNK_RADIUS;z++)for(let x=cx-CHUNK_RADIUS;x<=cx+CHUNK_RADIUS;x++){const key=`${x},${z}`;if(!chunks.has(key))wanted.push({x,z,key,d:(x-cx)*(x-cx)+(z-cz)*(z-cz)});}
    wanted.sort((a,b)=>a.d-b.d);pendingChunks=wanted;
    for(const [key,chunk] of chunks){const [x,z]=key.split(',').map(Number);if(Math.abs(x-cx)>CHUNK_RADIUS||Math.abs(z-cz)>CHUNK_RADIUS){root.remove(chunk);chunk.traverse(o=>{if(o.geometry && o.geometry!==shared.trunk && o.geometry!==shared.canopy && o.geometry!==shared.rock && o.geometry!==shared.crystal)o.geometry.dispose();});chunks.delete(key);}}
  }
  streamAround(new THREE.Vector3(0,0,0));
  const raycaster=new THREE.Raycaster();
  const gather=(origin,direction,maxDistance=5.8)=>{
    raycaster.set(origin,direction);raycaster.far=maxDistance;
    const targets=[];root.traverse(o=>{if(o.isInstancedMesh&&o.userData.resourceType)targets.push(o);});
    const hit=raycaster.intersectObjects(targets,false)[0];
    if(!hit||hit.instanceId===undefined)return null;
    const mesh=hit.object,index=hit.instanceId,matrix=new THREE.Matrix4(),position=new THREE.Vector3(),quaternion=new THREE.Quaternion(),scale=new THREE.Vector3();
    mesh.getMatrixAt(index,matrix);matrix.decompose(position,quaternion,scale);scale.setScalar(0);matrix.compose(position,quaternion,scale);mesh.setMatrixAt(index,matrix);mesh.instanceMatrix.needsUpdate=true;
    return {type:mesh.userData.resourceType,amount:1};
  };
  return {gather,update(dt,position){streamAround(position||new THREE.Vector3());if(pendingChunks.length){const next=pendingChunks.shift();if(!chunks.has(next.key))addChunk(next.x,next.z);}const t=performance.now()*.001;centerCrystal.rotation.y=t*.38;centerCrystal.position.y=2.65+Math.sin(t*1.2)*.16;ring.rotation.z=t*.12;motes.rotation.y+=dt*.006;},dispose(){pendingChunks.length=0;for(const c of chunks.values()){root.remove(c);c.traverse(o=>{if(o.geometry && o.geometry!==shared.trunk && o.geometry!==shared.canopy && o.geometry!==shared.rock && o.geometry!==shared.crystal)o.geometry.dispose();});}chunks.clear();root.traverse(o=>{if(o.geometry)o.geometry.dispose();});scene.remove(root);}};
}
