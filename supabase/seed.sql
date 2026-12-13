-- Development only. This starter catalog has no users, balances or fake transactions.
insert into petal.branches(name,address,contact) values
 ('Nizami','Nizami küçəsi 12, Bakı',''),('Ağ Şəhər','Mərkəzi prospekt 7, Bakı',''),
 ('Port Baku','Dənizkənarı bulvar 15, Bakı',''),('Gənclik','Bağ küçəsi 24, Bakı','')
 on conflict do nothing;
insert into petal.categories(name) values ('Saç baxımı'),('Saç prosedurları'),('Dırnaq baxımı'),('Saç boyaları'),('Dəriyə qulluq'),('Sərf materialları') on conflict do nothing;
with items(sku,name,brand,category,symbol,minimum,cost) as (values
 ('HC-001','Nəmləndirici şampun','Aster','Saç baxımı','əd',6,32.50),
 ('HC-002','İpək tərkibli kondisioner','Aster','Saç baxımı','əd',5,38.00),
 ('HC-003','Gül yağı ilə saç baxımı','Maison Rose','Saç baxımı','əd',3,41.55),
 ('TR-001','Bərpaedici saç maskası','Lino','Saç prosedurları','q',150,0.30),
 ('TR-002','Keratin məhlulu','Lino','Saç prosedurları','ml',180,0.42),
 ('TR-003','Baş dərisi üçün serum','Aster','Saç prosedurları','ml',60,1.32),
 ('NL-001','Gel üçün baza','Pearl','Dırnaq baxımı','əd',5,19.90),
 ('NL-002','Təbii tonlu gel lak','Pearl','Dırnaq baxımı','əd',4,24.00),
 ('NL-003','Kutikula yağı','Pearl','Dırnaq baxımı','ml',50,0.32),
 ('CL-001','Kül sarısı 8.1','Opal','Saç boyaları','əd',4,28.00),
 ('CL-002','Krem oksidləşdirici','Opal','Saç boyaları','L',2,23.00),
 ('CL-003','Saç açıcı toz','Opal','Saç boyaları','q',300,0.12),
 ('SK-001','Yumşaq təmizləyici','Maison Rose','Dəriyə qulluq','ml',250,0.16),
 ('SK-002','Sakitləşdirici sprey','Maison Rose','Dəriyə qulluq','əd',4,32.00),
 ('SP-001','Pambıq disklər','Linen','Sərf materialları','əd',40,0.05),
 ('SP-002','Nitril əlcəklər','Linen','Sərf materialları','əd',50,0.12)
), inserted as (
 insert into petal.products(name,sku,brand,category,unit,minimum,description)
 select i.name,i.sku,i.brand,c.id,u.id,i.minimum,'' from items i join petal.categories c on c.name=i.category
 join petal.units u on u.symbol=i.symbol on conflict do nothing returning id,sku
)
insert into petal.costs select p.id,i.cost from inserted p join items i on i.sku=p.sku;
