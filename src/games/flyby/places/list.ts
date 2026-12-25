// Every country, what else people call it, and how it may be used on a banner. No pictures here (they're in draw.ts), so checking an answer never loads them.
//
// code | name | other names people type | flag | outline | why not
// flag and outline: easy (nearly everybody), medium (about half), hard (a real "oh, of course"), or - (can't be used, and the last column says why).
// Countries with two dashes are only here so that a typing slip can never turn one country into another.
import type { Level } from '../data';

export interface PlaceInfo { code: string; name: string; also: string[]; flag: Level | null; outline: Level | null; why?: string }

const BLOB = 'its shape is a plain blob', ISLANDS = 'it’s a scatter of tiny islands', BORDER = 'where its border runs is argued over', ENCLAVES = 'its shape needs its neighbours to make sense', twin = (who: string) => `its flag has a near twin (${who})`, TEXT = 'its flag carries a sacred text';
const TABLE = `
ar | Argentina | | medium | medium
at | Austria | Osterreich | medium | hard
au | Australia | Oz | - | easy | ${twin('New Zealand')}
bb | Barbados | | hard | - | ${BLOB}
bd | Bangladesh | | hard | - | ${ENCLAVES}
be | Belgium | Belgique, Belgie | medium | - | ${BLOB}
bf | Burkina Faso | | hard | - | ${BLOB}
bg | Bulgaria | | hard | - | ${BLOB}
bi | Burundi | | hard | - | ${BLOB}
bj | Benin | | hard | - | ${BLOB}
br | Brazil | Brasil | easy | medium
bs | Bahamas | | hard | - | ${ISLANDS}
bw | Botswana | | hard | - | ${BLOB}
ca | Canada | | easy | easy
ch | Switzerland | Swiss, Schweiz, Suisse, Svizzera | easy | - | ${BLOB}
cl | Chile | | medium | medium
cm | Cameroon | Cameroun | hard | hard
cn | China | Peoples Republic of China, PRC | easy | - | ${BORDER}
co | Colombia | | - | hard | ${twin('Ecuador')}
cr | Costa Rica | | hard | hard
cu | Cuba | | medium | medium
cy | Cyprus | | hard | - | ${BORDER}
cz | Czechia | Czech Republic, Czech | medium | hard
de | Germany | Deutschland | easy | medium
dk | Denmark | Danmark | medium | hard
do | Dominican Republic | the Dominican, DR | hard | - | ${ENCLAVES}
dz | Algeria | | hard | - | ${BLOB}
ee | Estonia | | hard | - | ${BLOB}
eg | Egypt | | medium | hard
es | Spain | Espana | easy | medium
et | Ethiopia | | hard | - | ${BLOB}
fi | Finland | Suomi | medium | hard
fj | Fiji | | hard | - | ${ISLANDS}
fr | France | | easy | medium
ga | Gabon | | hard | - | ${BLOB}
gb | United Kingdom | UK, Great Britain, Britain, GB, United Kingdom of Great Britain and Northern Ireland | easy | easy
ge | Georgia | | hard | - | ${BORDER}
gh | Ghana | | hard | - | ${BLOB}
gm | Gambia | | hard | hard
gr | Greece | Hellas, Hellenic Republic | easy | medium
gt | Guatemala | | hard | - | ${BLOB}
gy | Guyana | | hard | - | ${BORDER}
hr | Croatia | Hrvatska | medium | hard
hu | Hungary | | hard | - | ${BLOB}
ie | Ireland | Eire, Republic of Ireland | - | medium | ${twin('Ivory Coast')}
il | Israel | | medium | - | ${BORDER}
in | India | Bharat | easy | - | ${BORDER}
is | Iceland | | medium | medium
it | Italy | Italia | easy | easy
jm | Jamaica | | easy | hard
jp | Japan | Nippon | easy | easy
ke | Kenya | | medium | - | ${BLOB}
kh | Cambodia | Kampuchea | hard | - | ${BLOB}
ki | Kiribati | | hard | - | ${ISLANDS}
kr | South Korea | Korea, Republic of Korea, S Korea | easy | hard
kw | Kuwait | | hard | - | ${BLOB}
kz | Kazakhstan | Kazakstan, Kazahkstan | hard | hard
la | Laos | Lao | hard | hard
lb | Lebanon | | medium | - | ${BLOB}
lk | Sri Lanka | Ceylon | hard | medium
lr | Liberia | | hard | - | ${BLOB}
lt | Lithuania | | hard | - | ${BLOB}
lv | Latvia | | hard | - | ${BLOB}
ma | Morocco | Maroc | medium | - | ${BORDER}
mg | Madagascar | | hard | medium
mk | North Macedonia | Macedonia | hard | - | ${BLOB}
mn | Mongolia | | hard | hard
mt | Malta | | hard | - | ${ISLANDS}
mu | Mauritius | | hard | - | ${BLOB}
mx | Mexico | | easy | medium
my | Malaysia | | medium | hard
mz | Mozambique | | hard | hard
na | Namibia | | hard | hard
ng | Nigeria | | medium | - | ${BLOB}
nl | Netherlands | Holland, Nederland | - | hard | ${twin('Luxembourg')}
no | Norway | Norge | medium | medium
np | Nepal | | medium | hard
nz | New Zealand | NZ, Aotearoa | - | easy | ${twin('Australia')}
om | Oman | | hard | - | ${ENCLAVES}
pa | Panama | | hard | hard
pe | Peru | | medium | hard
pg | Papua New Guinea | PNG | hard | hard
ph | Philippines | Pilipinas, Phillipines, Filipines, Phillippines | medium | medium
pk | Pakistan | | medium | - | ${BORDER}
pl | Poland | Polska | medium | - | ${BLOB}
pt | Portugal | | medium | medium
rs | Serbia | | hard | - | ${BORDER}
ru | Russia | Russian Federation | medium | - | ${BORDER}
rw | Rwanda | | hard | - | ${BLOB}
sc | Seychelles | | hard | - | ${ISLANDS}
se | Sweden | Sverige | easy | medium
sg | Singapore | | medium | - | ${BLOB}
sl | Sierra Leone | | hard | - | ${BLOB}
sn | Senegal | | hard | hard
so | Somalia | | hard | - | ${BORDER}
sr | Suriname | Surinam | hard | - | ${BLOB}
th | Thailand | | medium | medium
tn | Tunisia | | hard | hard
to | Tonga | | hard | - | ${ISLANDS}
tr | Turkey | Turkiye | easy | medium
tt | Trinidad and Tobago | Trinidad, Trinidad Tobago | hard | - | ${BLOB}
tz | Tanzania | | hard | - | ${BLOB}
ua | Ukraine | | medium | - | ${BORDER}
ug | Uganda | | hard | - | ${BLOB}
us | United States | USA, US, America, United States of America, the States | easy | easy
uy | Uruguay | | medium | - | ${BLOB}
vn | Vietnam | Viet Nam | medium | medium
za | South Africa | | medium | medium
zm | Zambia | | hard | hard
zw | Zimbabwe | | hard | - | ${BLOB}
ad | Andorra | | - | - | ${twin('Moldova and Romania')}
ae | United Arab Emirates | UAE, Emirates | hard | - | ${BLOB}
af | Afghanistan | | - | - | ${TEXT}
ag | Antigua and Barbuda | Antigua | hard | - | ${ISLANDS}
al | Albania | | medium | - | ${BLOB}
am | Armenia | | hard | - | ${BORDER}
ao | Angola | | hard | - | ${BLOB}
az | Azerbaijan | | hard | - | ${BORDER}
ba | Bosnia and Herzegovina | Bosnia, Bosnia Herzegovina | hard | - | ${BLOB}
bh | Bahrain | | - | - | ${twin('Qatar')}
bn | Brunei | | - | - | its flag is too fine to read from a dock
bo | Bolivia | | - | - | its flag has two versions
bt | Bhutan | | - | - | its flag is too fine to read from a dock
by | Belarus | | - | - | its flag is argued over
bz | Belize | | - | - | its flag is too fine to read from a dock
cd | Democratic Republic of the Congo | DR Congo, DRC, Congo Kinshasa, Zaire | - | - | it shares a name with its neighbour
cf | Central African Republic | CAR | hard | - | ${BLOB}
cg | Republic of the Congo | Congo, Congo Brazzaville | - | - | it shares a name with its neighbour
ci | Ivory Coast | Cote d'Ivoire | - | - | ${twin('Ireland')}
cv | Cape Verde | Cabo Verde | hard | - | ${ISLANDS}
dj | Djibouti | | hard | - | ${BLOB}
dm | Dominica | | - | - | its flag is too fine to read from a dock
ec | Ecuador | | - | - | ${twin('Colombia')}
er | Eritrea | | hard | - | ${ENCLAVES}
fm | Micronesia | Federated States of Micronesia | - | - | ${twin('Somalia')}
gd | Grenada | | hard | - | ${BLOB}
gn | Guinea | | - | - | ${twin('Mali')}
gq | Equatorial Guinea | | - | - | its flag is too fine to read from a dock
gw | Guinea Bissau | | hard | - | ${BLOB}
hn | Honduras | | - | - | ${twin('El Salvador')}
ht | Haiti | | - | - | its flag has two versions
id | Indonesia | | - | medium | ${twin('Monaco')}
iq | Iraq | | - | - | ${TEXT}
ir | Iran | Persia | - | - | ${TEXT}
jo | Jordan | | - | - | ${twin('Palestine')}
kg | Kyrgyzstan | Kirghizstan | hard | - | ${ENCLAVES}
km | Comoros | | - | - | ${ISLANDS}
kn | Saint Kitts and Nevis | Saint Kitts | hard | - | ${ISLANDS}
kp | North Korea | N Korea, DPRK | medium | - | ${BORDER}
lc | Saint Lucia | | hard | - | ${BLOB}
li | Liechtenstein | | - | - | its flag is too fine to read from a dock
ls | Lesotho | | hard | - | ${BLOB}
lu | Luxembourg | | - | - | ${twin('the Netherlands')}
ly | Libya | | - | - | its flag has changed too lately
mc | Monaco | | - | - | ${twin('Indonesia')}
md | Moldova | | - | - | ${twin('Andorra and Romania')}
me | Montenegro | | - | - | its flag is too fine to read from a dock
mh | Marshall Islands | | hard | - | ${ISLANDS}
ml | Mali | | - | - | ${twin('Guinea')}
mm | Myanmar | Burma | hard | - | ${BLOB}
mr | Mauritania | | - | - | its flag has changed too lately
mv | Maldives | | hard | - | ${ISLANDS}
mw | Malawi | | hard | hard
ne | Niger | | - | - | ${twin('India')}
ni | Nicaragua | | - | - | ${twin('El Salvador')}
nr | Nauru | | hard | - | ${BLOB}
ps | Palestine | | - | - | ${twin('Jordan')}
pw | Palau | | hard | - | ${ISLANDS}
py | Paraguay | | - | - | ${twin('the Netherlands')}
qa | Qatar | | - | - | ${twin('Bahrain')}
ro | Romania | | - | - | ${twin('Chad')}
sa | Saudi Arabia | Saudi, KSA | - | - | ${TEXT}
sb | Solomon Islands | Solomons | hard | - | ${ISLANDS}
sd | Sudan | | - | - | ${twin('Palestine')}
si | Slovenia | | - | - | ${twin('Slovakia')}
sk | Slovakia | | - | - | ${twin('Slovenia')}
sm | San Marino | | - | - | its flag is too fine to read from a dock
ss | South Sudan | | - | - | ${BORDER}
st | Sao Tome and Principe | Sao Tome | hard | - | ${ISLANDS}
sv | El Salvador | Salvador | - | - | ${twin('Nicaragua')}
sy | Syria | | - | - | its flag has changed too lately
sz | Eswatini | Swaziland | - | - | its flag is too fine to read from a dock
td | Chad | | - | - | ${twin('Romania')}
tg | Togo | | hard | - | ${BLOB}
tj | Tajikistan | | - | - | its flag is too fine to read from a dock
tl | East Timor | Timor Leste | hard | - | ${ENCLAVES}
tm | Turkmenistan | | - | - | its flag is too fine to read from a dock
tv | Tuvalu | | - | - | ${twin('Fiji')}
tw | Taiwan | | - | - | what it’s called is argued over
uz | Uzbekistan | | hard | - | ${ENCLAVES}
va | Vatican City | Vatican, Holy See | - | - | its flag is too fine to read from a dock
vc | Saint Vincent and the Grenadines | Saint Vincent | hard | - | ${ISLANDS}
ve | Venezuela | | hard | - | ${BORDER}
vu | Vanuatu | | hard | - | ${ISLANDS}
ws | Samoa | Western Samoa | hard | - | ${ISLANDS}
xk | Kosovo | | - | - | what it’s called is argued over
ye | Yemen | | - | - | ${twin('Egypt')}`;
const level = (s: string): Level | null => (s === '-' ? null : (s as Level));
export const PLACES: PlaceInfo[] = TABLE.trim().split('\n').map((row) => { const [code, name, also, flag, outline, why] = row.split('|').map((x) => x.trim()); return { code, name, also: also ? also.split(',').map((x) => x.trim()) : [], flag: level(flag), outline: level(outline), ...(why ? { why } : {}) }; });
/** Places that have names of their own but aren't on the list above. Typing one of these is an answer, not a slip. */
export const ELSEWHERE = ['England', 'Scotland', 'Wales', 'Northern Ireland', 'Greenland', 'Puerto Rico', 'Hong Kong', 'Bermuda', 'Gibraltar', 'Aruba', 'Tahiti', 'Hawaii', 'Texas', 'Alaska', 'Indiana', 'Siberia', 'Africa', 'Europe', 'Asia', 'Scandinavia', 'Tasmania', 'Sicily', 'Corsica', 'Crete', 'Sardinia'];
export const placeInfo = (code: string) => PLACES.find((p) => p.code === code);
