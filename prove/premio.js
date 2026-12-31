// Per le simulazioni: chi gioca rialza i caduti prima del guardiano, se può, e se no prende questo buff. RIALZA=0 davanti al comando: prende sempre il buff
module.exports = (R, s, id) => (process.env.RIALZA !== '0' && R.puoRialzare(s) ? R.rialzaCaduti(s) : R.scegliBuff(s, id));
