export const up = async (knex) => {
  await knex.raw('CREATE SCHEMA IF NOT EXISTS optimization');

  await knex.schema.withSchema('optimization').createTable('optimization_runs', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    table.string('name', 255).notNullable();
    table.string('algorithm', 100).notNullable();
    table.jsonb('locations').notNullable().defaultTo('[]');
    table.jsonb('matrix_ids').defaultTo('[]');
    table.jsonb('optimal_sequence').notNullable().defaultTo('[]');
    table.decimal('total_distance_km', 10, 3);
    table.decimal('total_duration_min', 10, 2);
    table.decimal('computed_distance_km', 10, 3);
    table.decimal('computed_duration_min', 10, 2);
    table.integer('run_time_ms').notNullable().defaultTo(0);
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
  });

  await knex.schema.withSchema('optimization').createTable('optimization_configurations', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.string('name', 255).notNullable();
    table.jsonb('config').notNullable().defaultTo('{}');
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
  });

  await knex.schema.withSchema('optimization').createTable('algorithm_metrics', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('run_id').notNullable().references('id').inTable('optimization_runs').onDelete('CASCADE');
    table.string('algorithm', 100).notNullable();
    table.decimal('distance_km', 10, 3).notNullable();
    table.decimal('duration_min', 10, 2).notNullable();
    table.integer('execution_time_ms').notNullable().defaultTo(0);
    table.jsonb('details').notNullable().defaultTo('{}');
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
  });
};

export const down = async (knex) => {
  await knex.schema.withSchema('optimization').dropTableIfExists('algorithm_metrics');
  await knex.schema.withSchema('optimization').dropTableIfExists('optimization_configurations');
  await knex.schema.withSchema('optimization').dropTableIfExists('optimization_runs');
  await knex.raw('DROP SCHEMA IF EXISTS optimization CASCADE');
};
