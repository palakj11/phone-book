/* Phonebook UI behavior: async delete on the index page.
 * Depends on jQuery. Works with the anti-forgery token rendered in the page.
 */
(function ($) {
    'use strict';

    function getAntiForgeryToken($form) {
        var token = $form.find('input[name="__RequestVerificationToken"]').val();
        if (!token) {
            token = $('#antiForgeryTokenForm input[name="__RequestVerificationToken"]').val();
        }
        return token;
    }

    function showInlineAlert(type, message) {
        var cssClass = type === 'success' ? 'alert alert-success' : 'alert alert-danger';
        var $existing = $('.js-inline-alert');
        if ($existing.length) {
            $existing.attr('class', 'js-inline-alert ' + cssClass).text(message);
            return;
        }

        $('<div />', {
            'class': 'js-inline-alert ' + cssClass,
            'role': 'alert',
            'text': message
        }).prependTo('.page-body');
    }

    $(function () {
        // Intercept delete forms on the index list and perform an async POST.
        $(document).on('submit', '.delete-contact-form', function (e) {
            e.preventDefault();

            var $form = $(this);
            var $button = $form.find('.js-delete-contact');
            var contactName = $form.data('contact-name') || 'this contact';
            var url = $form.attr('action');
            var token = getAntiForgeryToken($form);

            if (!window.confirm('Delete ' + contactName + '? This action cannot be undone.')) {
                return;
            }

            $button.prop('disabled', true).text('Deleting...');

            $.ajax({
                url: url,
                type: 'POST',
                headers: {
                    'X-Requested-With': 'XMLHttpRequest'
                },
                data: {
                    __RequestVerificationToken: token
                },
                success: function (response) {
                    var message = (response && response.message) ? response.message : 'Contact deleted.';

                    // Remove the row for immediate feedback.
                    var $row = $form.closest('tr');
                    $row.fadeOut(180, function () {
                        $row.remove();

                        // If no data rows remain, reload so the empty state/pagination is correct.
                        if ($('.contacts-table tbody tr').length === 0) {
                            window.location.reload();
                            return;
                        }

                        showInlineAlert('success', message);
                    });
                },
                error: function (xhr) {
                    var message = 'Unable to delete the contact. Please try again.';
                    if (xhr && xhr.responseJSON && xhr.responseJSON.message) {
                        message = xhr.responseJSON.message;
                    }
                    showInlineAlert('error', message);
                    $button.prop('disabled', false).text('Delete');
                }
            });
        });

        // Add a small visual cue when remote validation is pending (phone uniqueness check).
        var $phone = $('#PhoneNumber');
        if ($phone.length) {
            $phone.on('blur', function () {
                // jQuery unobtrusive validation triggers remote checks automatically.
                // No extra code needed; this hook exists as a clear extension point.
            });
        }
    });
})(jQuery);
