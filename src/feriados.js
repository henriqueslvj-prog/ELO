// Feriados nacionais (Brasil) e datas mundiais/comemorativas. Calculados localmente: não dependem de API externa.
const pad=n=>String(n).padStart(2,'0');
export const iso=(y,m,d)=>`${y}-${pad(m)}-${pad(d)}`;
const addDays=(y,m,d,n)=>{const t=new Date(Date.UTC(y,m-1,d+n));return iso(t.getUTCFullYear(),t.getUTCMonth()+1,t.getUTCDate())};
export function easter(y){const a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),mo=Math.floor((h+l-7*m+114)/31),da=((h+l-7*m+114)%31)+1;return [mo,da]}
// n-ésimo dia da semana (0=dom) de um mês; n=2 → 2º domingo
const nth=(y,m,wd,n)=>{const first=new Date(Date.UTC(y,m-1,1)).getUTCDay();return 1+((wd-first+7)%7)+7*(n-1)};
export function holidaysOfYear(y){
 const [em,ed]=easter(y);const L=[];
 const N=(m,d,name)=>L.push({date:iso(y,m,d),name,kind:'nacional'});
 const NA=(off,name)=>L.push({date:addDays(y,em,ed,off),name,kind:'nacional'});
 N(1,1,'Confraternização Universal');NA(-48,'Carnaval (segunda)');NA(-47,'Carnaval (terça)');NA(-2,'Sexta-feira Santa');NA(0,'Páscoa');
 N(4,21,'Tiradentes');N(5,1,'Dia do Trabalhador');NA(60,'Corpus Christi');N(9,7,'Independência do Brasil');N(10,12,'Nossa Senhora Aparecida');
 N(11,2,'Finados');N(11,15,'Proclamação da República');N(11,20,'Consciência Negra');N(12,25,'Natal');
 const W=(date,name)=>L.push({date,name,kind:'mundial'});
 W(iso(y,2,14),'Dia de São Valentim (Valentine\'s Day)');W(iso(y,3,8),'Dia Internacional da Mulher');W(iso(y,3,17),'Dia de São Patrício');W(iso(y,3,22),'Dia Mundial da Água');
 W(iso(y,4,7),'Dia Mundial da Saúde');W(iso(y,4,22),'Dia da Terra');W(iso(y,5,nth(y,5,0,2)),'Dia das Mães');W(iso(y,6,5),'Dia Mundial do Meio Ambiente');
 W(iso(y,6,12),'Dia dos Namorados (Brasil)');W(iso(y,8,nth(y,8,0,2)),'Dia dos Pais');W(iso(y,10,31),'Halloween');
 const tg=nth(y,11,4,4);W(iso(y,11,tg),'Thanksgiving (EUA)');W(iso(y,11,tg+1),'Black Friday');W(iso(y,12,24),'Véspera de Natal');W(iso(y,12,26),'Boxing Day');W(iso(y,12,31),'Réveillon');
 return L;
}
export function holidayMap(years){const m={};years.forEach(y=>holidaysOfYear(y).forEach(h=>{(m[h.date]=m[h.date]||[]).push(h)}));return m}
