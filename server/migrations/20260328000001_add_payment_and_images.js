/**
 * Add payment and image fields to existing tables
 */

exports.up = async function(knex) {
  // Add payment fields to bookings table
  await knex.schema.table('bookings', (table) => {
    table.string('payment_order_id').nullable();
    table.string('payment_id').nullable();
    table.string('refund_id').nullable();
    table.enum('payment_status', ['pending', 'paid', 'refunded', 'failed']).defaultTo('pending');
    table.decimal('payment_amount', 10, 2).nullable();
  });

  // Add image fields to users table
  await knex.schema.table('users', (table) => {
    table.string('profile_image').nullable();
    table.string('shop_image').nullable();
  });

  // Add image field to services table
  await knex.schema.table('services', (table) => {
    table.string('service_image').nullable();
  });

  console.log('✅ Added payment and image fields');
};

exports.down = async function(knex) {
  // Remove payment fields from bookings
  await knex.schema.table('bookings', (table) => {
    table.dropColumn('payment_order_id');
    table.dropColumn('payment_id');
    table.dropColumn('refund_id');
    table.dropColumn('payment_status');
    table.dropColumn('payment_amount');
  });

  // Remove image fields from users
  await knex.schema.table('users', (table) => {
    table.dropColumn('profile_image');
    table.dropColumn('shop_image');
  });

  // Remove image field from services
  await knex.schema.table('services', (table) => {
    table.dropColumn('service_image');
  });

  console.log('✅ Removed payment and image fields');
};
