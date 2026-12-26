import * as THREE from 'three';

const CHUNK_SIZE = 40;
const CHUNK_RADIUS = 2;
const SEGMENTS = 28;
const mat = (color, roughness=0.9, metalness=0) => new THREE.MeshStandardMaterial({color, roughness, metalness, flatShading:true});
const shared = {
  trunk: new THREE.CylinderGeometry(0.28,0.42,2.8,6),
  canopy: new THREE.IcosahedronGeometry(1.65,1),
  rock: new THREE.IcosahedronGeometry(1,1),
  crystal: new THREE.OctahedronGeometry(1,0),
  trunkMat: mat('#76503a'),
  leafMats: [mat('#285d4a'),mat('#34785a'),mat('#4d9165')],
  rockMats: [mat('#65747a'),mat('#818c89'),mat('#4c6068')],
  crystalMat: new THREE.MeshStandardMaterial({color:'#70e4d8',roughness:.2,metalness:.28,emissive:'#126d70',emissiveIntensity:.7}),
  crystalPurple: new THREE.MeshStandardMaterial({color:'#c18aff',roughness:.18,metalness:.25,emissive:'#552c8b',emissiveIntensity:.8})
};

function hash(x,z,seed=0){const v=Math.sin(x*127.1+z*311.7+seed*74.7)*43758.5453;return v-Math.floor(v);}
function smoothNoise(x,z){
  const ix=Math.floor(x), iz=Math.floor(z), fx=x-ix, fz=z-iz;
  const sx=fx*fx*(3-2*fx), sz=fz*fz*(3-2*fz);
  const a=hash(ix,iz), b=hash(ix+1,iz), c=hash(ix,iz+1), d=hash(ix+1,iz+1);
  return THREE.MathUtils.lerp(THREE.MathUtils.lerp(a,b,sx),THREE.MathUtils.lerp(c,d,sx),sz);
}
export function terrainHeight(x,z){
  const d=Math.hypot(x,z);
  const broad=(smoothNoise(x*.018,z*.018)-.5)*15;
  const mid=(smoothNoise(x*.052+40,z*.052-20)-.5)*4.2;
  const detail=(smoothNoise(x*.16-17,z*.16+31)-.5)*1.35;
  const ridge=Math.max(0,Math.sin(x*.035+smoothNoise(x*.012,z*.012)*2)*Math.cos(z*.04))*3.1;
  const spawnBlend=THREE.MathUtils.smoothstep(d,7,20);
  return .55 + (broad+mid+detail+ridge)*spawnBlend;
}
function createTerrainChunk(cx,cz){
  const geometry=new THREE.BufferGeometry();
  const positions=[], colors=[], indices=[];
  for(let z=0;z<=SEGMENTS;z++) for(let x=0;x<=SEGMENTS;x++){
    const wx=cx*CHUNK_SIZE+x/SEGMENTS*CHUNK_SIZE;
    const wz=cz*CHUNK_SIZE+z/SEGMENTS*CHUNK_SIZE;
    const h=terrainHeight(wx,wz);
    positions.push(x/SEGMENTS*CHUNK_SIZE,h,z/SEGMENTS*CHUNK_SIZE);
    const n=smoothNoise(wx*.12,wz*.12), fine=smoothNoise(wx*.42+8,wz*.42-5);
    const rock=THREE.MathUtils.clamp((h-4)/8,0,.88);
    const grass=new THREE.Color().setRGB(.13+n*.10+fine*.035,.29+n*.13+fine*.045,.13+n*.065+fine*.025);
    const stone=new THREE.Color().setRGB(.34+fine*.08,.37+fine*.08,.36+fine*.07);
    grass.lerp(stone,rock);
    colors.push(grass.r,grass.g,grass.b);
  }
  for(let z=0;z<SEGMENTS;z++) for(let x=0;x<SEGMENTS;x++){
    const a=z*(SEGMENTS+1)+x,b=a+1,c=a+SEGMENTS+1,d=c+1;
    indices.push(a,c,b,b,c,d);
  }
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geometry.setIndex(indices); geometry.computeVertexNormals();
  const terrain=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,metalness:0}));
  terrain.position.set(cx*CHUNK_SIZE,0,cz*CHUNK_SIZE); terrain.receiveShadow=true; terrain.frustumCulled=true;
  return terrain;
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
    const palette=(i+1)%3, leafY=y+3.0*scale, leafR=hash(i,cx+cz,11)*Math.PI*2;
    crowns[palette].push({x:lx,y:leafY,z:lz,sx:1.02*scale,sy:1.02*scale,sz:1.02*scale,ry:leafR});
    crowns[(palette+1)%3].push({x:lx-.72*scale,y:leafY-.28*scale,z:lz+.18*scale,sx:.76*scale,sy:.78*scale,sz:.78*scale,ry:leafR+1.7});
    crowns[(palette+2)%3].push({x:lx+.62*scale,y:leafY-.22*scale,z:lz-.24*scale,sx:.72*scale,sy:.76*scale,sz:.74*scale,ry:leafR+3.1});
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
  const waterUniforms={uTime:{value:0}};
  const waterMaterial=new THREE.ShaderMaterial({uniforms:waterUniforms,vertexShader:'uniform float uTime; varying vec2 vUv; varying vec3 vWorld; void main(){vUv=uv; vec3 p=position; p.z += sin(p.x*.018+uTime*.7)*.22 + cos(p.y*.025-uTime*.55)*.16; vec4 world=modelMatrix*vec4(p,1.0); vWorld=world.xyz; gl_Position=projectionMatrix*viewMatrix*world;}',fragmentShader:'uniform float uTime; varying vec2 vUv; varying vec3 vWorld; void main(){float a=sin(vWorld.x*.035+uTime*.7)*cos(vWorld.z*.028-uTime*.5); float b=sin((vWorld.x+vWorld.z)*.075-uTime*.9); float glint=smoothstep(.72,.98,a*.5+b*.5); vec3 deep=vec3(.035,.19,.25); vec3 shallow=vec3(.10,.39,.46); vec3 col=mix(deep,shallow,.28+.16*a); col+=vec3(.12,.22,.22)*glint*.22; gl_FragColor=vec4(col,1.0);}',side:THREE.DoubleSide});
  const water=new THREE.Mesh(new THREE.PlaneGeometry(2400,2400,1,1),waterMaterial);water.rotation.x=-Math.PI/2;water.position.y=-7;root.add(water);
  // A distinct central arrival platform anchors the procedural wilderness.
  const pad=new THREE.Group();pad.position.y=.66;root.add(pad);
  const padBase=new THREE.Mesh(new THREE.CylinderGeometry(7.2,8,1.15,8),mat('#263f49',.58,.25));padBase.position.y=-.22;padBase.castShadow=true;padBase.receiveShadow=true;pad.add(padBase);
  const padTop=new THREE.Mesh(new THREE.CylinderGeometry(6.65,6.65,.16,8),mat('#71948b',.42,.12));padTop.position.y=.39;padTop.receiveShadow=true;pad.add(padTop);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(5.8,.13,8,48),new THREE.MeshStandardMaterial({color:'#78e3cf',emissive:'#1c8e83',emissiveIntensity:.55,metalness:.55,roughness:.28}));ring.rotation.x=Math.PI/2;ring.position.y=.5;pad.add(ring);
  const pylons=[];for(let i=0;i<8;i++){const a=i*Math.PI/4;pylons.push({x:Math.cos(a)*6.5,y:.95,z:Math.sin(a)*6.5,sx:.42,sy:2.6,sz:.42,ry:a});}
  makeInstances(pad,new THREE.BoxGeometry(1,1,1),mat('#5d7d80',.45,.25),pylons);
  const centerCrystal=new THREE.Mesh(new THREE.OctahedronGeometry(1.55,1),shared.crystalPurple);centerCrystal.position.set(0,2.65,0);centerCrystal.castShadow=true;pad.add(centerCrystal);
  const cloudGeo=new THREE.SphereGeometry(1,7,5);
  const cloudMat=new THREE.MeshStandardMaterial({color:0xf0fbf5,roughness:1,transparent:true,opacity:.76,depthWrite:false,flatShading:true});
  const cloudField=new THREE.Group();cloudField.name='DriftingVoxelClouds';
  const cloudMesh=new THREE.InstancedMesh(cloudGeo,cloudMat,84),cloudDummy=new THREE.Object3D();
  for(let i=0;i<84;i++){const a=hash(i,41)*Math.PI*2,r=38+hash(i,42)*145,s=2.8+hash(i,43)*5.8;cloudDummy.position.set(Math.cos(a)*r,42+hash(i,44)*24,Math.sin(a)*r);cloudDummy.scale.set(s*1.7,s*.42,s);cloudDummy.rotation.y=a;cloudDummy.updateMatrix();cloudMesh.setMatrixAt(i,cloudDummy.matrix);}
  cloudMesh.instanceMatrix.needsUpdate=true;cloudField.add(cloudMesh);root.add(cloudField);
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
  return {gather,update(dt,position){streamAround(position||new THREE.Vector3());if(pendingChunks.length){const next=pendingChunks.shift();if(!chunks.has(next.key))addChunk(next.x,next.z);}const t=performance.now()*.001;waterUniforms.uTime.value=t;cloudField.position.x=Math.sin(t*.018)*9;cloudField.position.z=Math.cos(t*.014)*7;centerCrystal.rotation.y=t*.38;centerCrystal.position.y=2.65+Math.sin(t*1.2)*.16;ring.rotation.z=t*.12;motes.rotation.y+=dt*.006;},dispose(){pendingChunks.length=0;for(const c of chunks.values()){root.remove(c);c.traverse(o=>{if(o.geometry && o.geometry!==shared.trunk && o.geometry!==shared.canopy && o.geometry!==shared.rock && o.geometry!==shared.crystal)o.geometry.dispose();});}chunks.clear();root.traverse(o=>{if(o.geometry)o.geometry.dispose();});scene.remove(root);}};
}
