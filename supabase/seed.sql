-- Development only. This starter catalog has no users, balances or fake transactions.
insert into petal.branches(name,address,contact) values
 ('Nizami','12 Nizami Street, Baku',''),('White City','7 Central Avenue, Baku',''),
 ('Port Baku','15 Seaside Boulevard, Baku',''),('Ganjlik','24 Garden Street, Baku','')
 on conflict do nothing;
insert into petal.categories(name) values ('Hair care'),('Treatments'),('Nails'),('Hair color'),('Skin care'),('Supplies') on conflict do nothing;
with items(sku,name,brand,category,symbol,minimum,cost) as (values
 ('HC-001','Hydrating Shampoo','Aster','Hair care','pc',6,32.50),
 ('HC-002','Silk Conditioner','Aster','Hair care','pc',5,38.00),
 ('HC-003','Rose Hair Oil','Maison Rose','Hair care','pc',3,41.55),
 ('TR-001','Bond Repair Mask','Lino','Treatments','g',150,0.30),
 ('TR-002','Keratin Treatment','Lino','Treatments','ml',180,0.42),
 ('TR-003','Scalp Serum','Aster','Treatments','ml',60,1.32),
 ('NL-001','Gel Base Coat','Pearl','Nails','pc',5,19.90),
 ('NL-002','Nude Gel Polish','Pearl','Nails','pc',4,24.00),
 ('NL-003','Cuticle Oil','Pearl','Nails','ml',50,0.32),
 ('CL-001','Ash Blonde 8.1','Opal','Hair color','pc',4,28.00),
 ('CL-002','Cream Developer','Opal','Hair color','L',2,23.00),
 ('CL-003','Lightening Powder','Opal','Hair color','g',300,0.12),
 ('SK-001','Gentle Cleanser','Maison Rose','Skin care','ml',250,0.16),
 ('SK-002','Calming Mist','Maison Rose','Skin care','pc',4,32.00),
 ('SP-001','Cotton Pads','Linen','Supplies','pc',40,0.05),
 ('SP-002','Nitrile Gloves','Linen','Supplies','pc',50,0.12)
), inserted as (
 insert into petal.products(name,sku,brand,category,unit,minimum,description)
 select i.name,i.sku,i.brand,c.id,u.id,i.minimum,'' from items i join petal.categories c on c.name=i.category
 join petal.units u on u.symbol=i.symbol on conflict do nothing returning id,sku
)
insert into petal.costs select p.id,i.cost from inserted p join items i on i.sku=p.sku;
