-- OPCIONAL: categorías iniciales (las 6 acordadas para NYOR). Puedes editarlas luego desde el panel.
insert into public.categories (slug, name, sort_order) values
  ('perfumeria', 'Perfumería', 10),
  ('moda', 'Moda', 20),
  ('belleza-y-cuidado', 'Belleza y cuidado', 30),
  ('accesorios', 'Accesorios', 40),
  ('calzado', 'Calzado', 50),
  ('otros-productos', 'Otros productos', 60)
on conflict (slug) do nothing;
