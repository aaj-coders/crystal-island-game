import * as THREE from 'three';

const mat = (color, roughness=1) => new THREE.MeshStandardMaterial({color,roughness,flatShading:true});
// Reuse one cube buffer for all block props; dimensions are applied through mesh scale.
const unitBlockGeometry = new THREE.BoxGeometry(1,1,1);
function box(parent, x,y,z, sx,sy,sz, material, cast=true){
  const mesh = new THREE.Mesh(unitBlockGeometry,material);
  mesh.position.set(x,y,z); mesh.scale.set(sx,sy,sz);
  mesh.castShadow=cast; mesh.receiveShadow=false; parent.add(mesh); return mesh;
}
export function createWorld(scene){
  const hemi = new THREE.HemisphereLight('#e6fff1','#536b58',2.0); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#fff0d2',3.0); sun.position.set(-24,38,20); sun.castShadow=true;
  sun.shadow.mapSize.set(512,512); sun.shadow.camera.left=-45;sun.shadow.camera.right=45;sun.shadow.camera.top=45;sun.shadow.camera.bottom=-45;scene.add(sun);
  const groundMat=mat('#527b60'), grass=mat('#6d9468'), darkGrass=mat('#456b55'), stone=mat('#727f7b'), timber=mat('#986c48'), leaf=mat('#39765d'), leaf2=mat('#5c946b'), crystal=mat('#67d8ce');
  box(scene,0,-1.1,0,100,2,100,groundMat,false);
  // Broad modular voxel terrain patches
  for(let i=0;i<42;i++){
    const x=((i*17)%76)-38, z=((i*29)%76)-38;
    if(Math.abs(x)<9&&Math.abs(z)<9) continue;
    box(scene,x,-.12,z,3+(i%3),.45,3+(i%4),i%4===0?darkGrass:grass,false);
  }
  // Low-poly trees made from stacked block forms
  for(let i=0;i<34;i++){
    const x=((i*23)%72)-36,z=((i*31)%72)-36;
    if(Math.abs(x)<11&&Math.abs(z)<11) continue;
    box(scene,x,.9,z,.65,2,.65,timber);
    box(scene,x,.1+((i%3)*.3),z,2.5,2.2,2.5,i%2?leaf:leaf2);
    box(scene,x,.9+(i%2)*.25,z,1.8,1.6,1.8,leaf);
  }
  // Distinctive slate outcrops and Aether markers
  for(let i=0;i<15;i++){
    const x=((i*19)%64)-32,z=((i*13)%64)-32;
    if(Math.abs(x)<8&&Math.abs(z)<8) continue;
    const rock=box(scene,x,.55,z,2.2,1.4,2,stone); rock.rotation.y=(i*.7);
    if(i%3===0){const shard=box(scene,x,.95,z, .45,1.8,.45,crystal);shard.rotation.z=.22;shard.rotation.y=.4;}
  }
  // Raised spawn platform with four corner pillars
  const platform=mat('#293e42'), trim=mat('#8de0bd');
  box(scene,0,-.15,0,13,.7,13,platform);
  box(scene,0,.22,0,11.5,.12,11.5,trim,false);
  for(const [x,z] of [[-5,-5],[5,-5],[-5,5],[5,5]]) box(scene,x,.9,z,.55,1.8,.55,stone);
  // Water basin
  const water=new THREE.Mesh(new THREE.BoxGeometry(15,.18,10),new THREE.MeshStandardMaterial({color:'#3c9ca6',roughness:.25,metalness:.12,transparent:true,opacity:.83}));
  water.position.set(23,-.05,-19);scene.add(water);
  // Distant stepped ridges
  for(let i=0;i<14;i++){const x=-48+i*7;box(scene,x,1.2,-47,7,3+(i%4)*2,5,stone,false);}
  const group=new THREE.Group();scene.add(group);
  const crystals=[];
  for(let i=0;i<6;i++){const c=box(group,-12+i*4,1.2,-12-(i%2)*2,.55,2.5,.55,crystal);c.rotation.z=.18;crystals.push(c);}
  return {update(dt){group.rotation.y+=dt*.08;crystals.forEach((c,i)=>{c.position.y=1.2+Math.sin(performance.now()*.001+i)*.12;});}};
}
