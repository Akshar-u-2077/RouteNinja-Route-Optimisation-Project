export const up = async (knex) => {
  await knex.raw('CREATE SCHEMA IF NOT EXISTS geospatial');

  await knex.schema.withSchema('geospatial').createTable('locations', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.string('name', 255).notNullable();
    table.string('address', 500).notNullable();
    table.decimal('latitude', 10, 8).notNullable();
    table.decimal('longitude', 11, 8).notNullable();
    table.string('place_id', 255);
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
  });

  await knex.schema.withSchema('geospatial').createTable('geocoding_results', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.string('query', 500).notNullable();
    table.string('formatted_address', 500).notNullable();
    table.decimal('latitude', 10, 8).notNullable();
    table.decimal('longitude', 11, 8).notNullable();
    table.string('place_id', 255);
    table.decimal('confidence', 5, 4);
    table.string('source', 50).notNullable().defaultTo('nominatim');
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
  });

  await knex.schema.withSchema('geospatial').createTable('location_sets', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    table.string('name', 255).notNullable();
    table.jsonb('locations').notNullable().defaultTo('[]');
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
  });

  await knex.schema.withSchema('geospatial').createTable('matrices', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.string('name', 255).notNullable();
    table.jsonb('location_ids').notNullable().defaultTo('[]');
    table.jsonb('distances_km').notNullable().defaultTo('{}');
    table.jsonb('durations_min').notNullable().defaultTo('{}');
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
  });
};

export const down = async (knex) => {
  await knex.schema.withSchema('geospatial').dropTableIfExists('matrices');
  await knex.schema.withSchema('geospatial').dropTableIfExists('location_sets');
  await knex.schema.withSchema('geospatial').dropTableIfExists('geocoding_results');
  await knex.schema.withSchema('geospatial').dropTableIfExists('locations');
  await knex.raw('DROP SCHEMA IF EXISTS geospatial CASCADE');
};
