-- Seed data
insert into properties (id, name, description, host_chat_id) values
  ('11111111-1111-1111-1111-111111111111', 'Cozy Downtown Apartment', 'Charming apartment in the city center', '123456789');

insert into rooms (id, property_id, name, description, max_guests, base_price, is_available) values
  ('22222222-2222-2222-2222-222222222222', '11111111-1111-1111-1111-111111111111', 'Deluxe Suite', 'Spacious suite with city views', 4, 120, true),
  ('33333333-3333-3333-3333-333333333333', '11111111-1111-1111-1111-111111111111', 'Cozy Room', 'Comfortable room for two', 2, 80, true);