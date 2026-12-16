// Low-precision geocentric ephemerides, sufficient for a dashboard sky.
// Angles follow the astronomical convention: azimuth clockwise from north.
const RAD=Math.PI/180, TAU=2*Math.PI
const finite=(n,fallback=0)=>Number.isFinite(Number(n))&&n!==null?Number(n):fallback
function equatorial(longitude,latitude=0){
 const ob=23.4397*RAD
 return {ra:Math.atan2(Math.sin(longitude)*Math.cos(ob)-Math.tan(latitude)*Math.sin(ob),Math.cos(longitude)),
  dec:Math.asin(Math.sin(latitude)*Math.cos(ob)+Math.cos(latitude)*Math.sin(ob)*Math.sin(longitude))}
}
function horizon(ra,dec,date,latitude,longitude){
 const d=date/86400000-10957.5,lat=latitude*RAD
 const H=(280.16+360.9856235*d+longitude)*RAD-ra
 return {elevation:Math.asin(Math.sin(lat)*Math.sin(dec)+Math.cos(lat)*Math.cos(dec)*Math.cos(H))/RAD,
  azimuth:((Math.atan2(Math.sin(H),Math.cos(H)*Math.sin(lat)-Math.tan(dec)*Math.cos(lat))/RAD+180)%360+360)%360}
}
function ephemeris(date,latitude,longitude){
 const d=date/86400000-10957.5,M=(357.5291+.98560028*d)*RAD
 const L=M+(1.9148*Math.sin(M)+.02*Math.sin(2*M)+.0003*Math.sin(3*M))*RAD+102.9372*RAD+Math.PI
 const sun=equatorial(L)
 const ml=(218.316+13.176396*d)*RAD,mm=(134.963+13.064993*d)*RAD,mf=(93.272+13.22935*d)*RAD
 const moon=equatorial(ml+6.289*RAD*Math.sin(mm),5.128*RAD*Math.sin(mf))
 const elongation=Math.acos(Math.max(-1,Math.min(1,Math.sin(sun.dec)*Math.sin(moon.dec)+Math.cos(sun.dec)*Math.cos(moon.dec)*Math.cos(sun.ra-moon.ra))))
 const waxing=Math.sin(ml-L)>=0
 return {sun:horizon(sun.ra,sun.dec,date,latitude,longitude),moon:horizon(moon.ra,moon.dec,date,latitude,longitude),
  phase:waxing?elongation/TAU:1-elongation/TAU,illumination:(1-Math.cos(elongation))/2}
}
function projectSky(azimuth,elevation,bearing=180){
 const delta=((azimuth-bearing+540)%360)-180
 return {x:.5+delta/180,y:.94-.86*Math.sin(elevation*RAD),visible:elevation> -3&&Math.abs(delta)<100}
}
// Bright-star catalog: J2000 right ascension hours, declination degrees, magnitude.
const STAR_CATALOG=[
 ['Sirius',6.7525,-16.716,-1.46],['Canopus',6.3992,-52.696,-.74],['Arcturus',14.261,19.182,-.05],
 ['Vega',18.6156,38.784,.03],['Capella',5.2782,45.998,.08],['Rigel',5.2423,-8.202,.13],
 ['Betelgeuse',5.9195,7.407,.42],['Bellatrix',5.4189,6.35,1.64],['Saiph',5.7959,-9.67,2.06],
 ['Alnitak',5.6793,-1.943,1.77],['Alnilam',5.6036,-1.202,1.69],['Mintaka',5.5334,-.299,2.23],
 ['Dubhe',11.0621,61.751,1.79],['Merak',11.0307,56.382,2.37],['Phecda',11.8972,53.695,2.44],
 ['Megrez',12.2571,57.033,3.31],['Alioth',12.9005,55.96,1.77],['Mizar',13.3987,54.925,2.27],['Alkaid',13.7923,49.313,1.86],
 ['Schedar',.6751,56.537,2.23],['Caph',.1529,59.15,2.28],['Gamma Cas',.9451,60.717,2.15],
 ['Ruchbah',1.4303,60.235,2.68],['Segin',1.9066,63.67,3.35],['Deneb',20.6905,45.28,1.25],
 ['Altair',19.8464,8.868,.77],['Antares',16.4901,-26.432,.96],['Polaris',2.5303,89.264,1.98],
 ['Acrux',12.4433,-63.099,.76],['Mimosa',12.7953,-59.689,1.25],['Gacrux',12.5194,-57.113,1.59],['Delta Cru',12.2524,-58.749,2.8]
]
const CONSTELLATIONS=[['Betelgeuse','Bellatrix','Mintaka','Alnilam','Alnitak','Saiph','Rigel','Mintaka'],
 ['Betelgeuse','Alnitak'],['Dubhe','Merak','Phecda','Megrez','Dubhe'],['Megrez','Alioth','Mizar','Alkaid'],
 ['Caph','Schedar','Gamma Cas','Ruchbah','Segin'],['Deneb','Vega','Altair','Deneb'],['Acrux','Gacrux'],['Mimosa','Delta Cru']]
function skyTime(value){const n=Date.parse(value);return Number.isFinite(n)?n:Date.now()}
