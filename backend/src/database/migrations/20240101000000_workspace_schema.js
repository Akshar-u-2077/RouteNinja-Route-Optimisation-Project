export const up = async (knex) => {
  await knex.raw('CREATE SCHEMA IF NOT EXISTS workspace');

  await knex.schema.withSchema('workspace').createTable('users', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.string('name', 255).notNullable();
    table.string('email', 255).notNullable().unique();
    table.string('password_hash', 255).notNullable();
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
  });

  await knex.schema.withSchema('workspace').createTable('profiles', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    table.string('phone', 50);
    table.text('address');
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
  });

  await knex.schema.withSchema('workspace').createTable('vehicles', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    table.string('name', 255).notNullable();
    table.string('vehicle_type', 100).notNullable();
    table.decimal('fuel_efficiency_km_per_l', 10, 2).notNullable().defaultTo(15);
    table.decimal('fuel_price_inr_per_l', 10, 2).notNullable().defaultTo(100);
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
  });

  await knex.schema.withSchema('workspace').createTable('saved_routes', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    table.string('name', 255).notNullable();
    table.text('description');
    table.jsonb('locations').notNullable();
    table.decimal('total_distance_km', 10, 3);
    table.decimal('total_duration_min', 10, 2);
    table.string('algorithm', 100);
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
  });

  await knex.schema.withSchema('workspace').createTable('route_history', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    table.uuid('saved_route_id').references('id').inTable('saved_routes').onDelete('SET NULL');
    table.jsonb('route_data').notNullable();
    table.timestamp('viewed_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
  });

  await knex.schema.withSchema('workspace').createTable('user_preferences', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('user_id').notNullable().unique().references('id').inTable('users').onDelete('CASCADE');
    table.string('default_algorithm', 100).notNullable().defaultTo('nn_2opt');
    table.jsonb('map_settings').notNullable().defaultTo({});
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
  });
};

export const down = async (knex) => {
  await knex.schema.withSchema('workspace').dropTableIfExists('user_preferences');
  await knex.schema.withSchema('workspace').dropTableIfExists('route_history');
  await knex.schema.withSchema('workspace').dropTableIfExists('saved_routes');
  await knex.schema.withSchema('workspace').dropTableIfExists('vehicles');
  await knex.schema.withSchema('workspace').dropTableIfExists('profiles');
  await knex.schema.withSchema('workspace').dropTableIfExists('users');
  await knex.raw('DROP SCHEMA IF EXISTS workspace CASCADE');
};
