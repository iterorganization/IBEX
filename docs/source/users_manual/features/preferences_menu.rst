.. _`Preferences menu`:

===================
Preferences menu
===================

The menu button at the right end of the header (☰) opens the user preferences and help:

- **Template folders…** sets the location of the folders that contain your templates;
- **Appearance…** chooses the theme of IBEX and the default background of the plots (see `Appearance`_ below);
- **Documentation** and **Report an issue** open this documentation and the IBEX GitHub issues in your web browser;
- the last line shows the IBEX version.

.. image:: images/app_menu.png
   :alt: Menu opened from the button at the right end of the header
   :align: center

IBEX has no menu bar. Two keyboard shortcuts are still available: :kbd:`F11` toggles full screen and :kbd:`Ctrl+Shift+I` opens the developer tools.

.. image:: images/template_preferences.png
   :alt: Modal to select folders containing templates
   :align: center

Once defined, when creating a configuration, the selectable templates will be accessible in the "Template from folders" list. The templates of these folders can also be given by name on the command line, with ``--template`` (see :ref:`Command-line options`).

.. image:: images/template_creation.png
   :alt: Modal to create configuration and select template
   :align: center

Appearance
----------

**Appearance…** opens a window with two choices, applied when you click **Save** and kept for your next sessions (in ``~/.ibexConfig``):

.. image:: images/appearance_preferences.png
   :alt: Appearance window with the theme and the default plot background
   :align: center

- **Theme**: *Light* (default) or *Dark*, for the whole window: header, node tree, menus, windows and plots.
- **Default plot background**: the background of the plots that don't choose their own (see :ref:`Visual customization <customization-global>`).
  *Follow theme* (default) draws the plots on white with the light theme and on dark grey with the dark theme. *White*, *Grey* and *Dark* keep that
  background whatever the theme.

