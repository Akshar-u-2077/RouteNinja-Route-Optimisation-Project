export const up = async (knex) => {
  await knex.raw('CREATE SCHEMA IF NOT EXISTS intelligence');

  await knex.schema.withSchema('intelligence').createTable('simulation_runs', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    table.string('name', 255).notNullable();
    table.jsonb('route_data').notNullable().defaultTo('{}');
    table.jsonb('parameters').notNullable().defaultTo('{}');
    table.jsonb('results').notNullable().defaultTo('{}');
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
  });

  await knex.schema.withSchema('intelligence').createTable('route_comparisons', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    table.string('name', 255).notNullable();
    table.jsonb('comparison_data').notNullable().defaultTo('{}');
    table.decimal('distance_diff_km', 10, 3);
    table.decimal('duration_diff_min', 10, 2);
    table.decimal('fuel_cost_diff_inr', 10, 2);
    table.decimal('time_saved_min', 10, 2);
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
  });

  await knex.schema.withSchema('intelligence').createTable('analysis_results', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    table.string('analysis_type', 100).notNullable();
    table.jsonb('input_data').notNullable().defaultTo('{}');
    table.jsonb('output_data').notNullable().defaultTo('{}');
    table.decimal('fuel_cost_inr', 10, 2);
    table.decimal('fuel_consumption_liters', 10, 3);
    table.decimal('carbon_emissions_kg', 10, 3);
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
  });
};

export const down = async (knex) => {
  await knex.schema.withSchema('intelligence').dropTableIfExists('analysis_results');
  await knex.schema.withSchema('intelligence').dropTableIfExists('route_comparisons');
  await knex.schema.withSchema('intelligence').dropTableIfExists('simulation_runs');
  await knex.raw('DROP SCHEMA IF EXISTS intelligence CASCADE');
};
