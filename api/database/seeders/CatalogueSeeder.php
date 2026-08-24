<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Models\Boutique;
use App\Models\Categorie;
use App\Models\Produit;
use Illuminate\Database\Seeder;
use RuntimeException;

class CatalogueSeeder extends Seeder
{
    private const PRODUITS = [
        [
            'nom' => 'Panier Raphia « Baobab »',
            'description' => 'Panier tressé main en raphia de Manakara, anses en cuir végétal. Motifs géométriques inspirés du lamba.',
            'prix' => 85000,
            'stock' => 42,
            'categorie' => 'Vannerie',
            'boutique' => 0,
            'photo' => '/images/product-panier-raphia.jpg',
        ],
        [
            'nom' => 'Corbeille géométrique en raphia',
            'description' => 'Corbeille à motifs géométriques, teintures végétales obtenues à partir d\'écorces locales.',
            'prix' => 45000,
            'stock' => 42,
            'categorie' => 'Vannerie',
            'boutique' => 0,
            'photo' => '/images/product-geometric-raffia-basket.jpg',
        ],
        [
            'nom' => 'Corbeille de marché Sakalava',
            'description' => 'Grande corbeille de marché en raphia naturel, tressage serré, fond renforcé.',
            'prix' => 62000,
            'stock' => 24,
            'categorie' => 'Vannerie',
            'boutique' => 0,
            'photo' => '/images/product-geometric-raffia-basket.jpg',
        ],
        [
            'nom' => 'Set de trois paniers gigognes',
            'description' => 'Trois paniers de tailles décroissantes, tressage fin en jonc de Manakara.',
            'prix' => 145000,
            'stock' => 9,
            'categorie' => 'Vannerie',
            'boutique' => 0,
            'photo' => '/images/product-panier-raphia.jpg',
        ],
        [
            'nom' => 'Lamba landy en soie sauvage',
            'description' => 'Lamba tissé main en soie sauvage (landibe), rayures terre et vert forêt. Tissage des Hautes Terres.',
            'prix' => 250000,
            'stock' => 15,
            'categorie' => 'Textiles',
            'boutique' => 1,
            'photo' => '/images/product-silk-lamba.jpg',
        ],
        [
            'nom' => 'Écharpe Lamba Landy',
            'description' => 'Écharpe en soie sauvage, teinture indigo naturelle. Pièce tissée à Arivonimamo.',
            'prix' => 180000,
            'stock' => 0,
            'categorie' => 'Textiles',
            'boutique' => 1,
            'photo' => '/images/product-silk-lamba.jpg',
        ],
        [
            'nom' => 'Nappe brodée de Nosy Be',
            'description' => 'Nappe en coton brodée main, motifs floraux inspirés de la flore de Nosy Be.',
            'prix' => 96000,
            'stock' => 18,
            'categorie' => 'Broderie',
            'boutique' => 1,
            'photo' => '/images/product-silk-lamba.jpg',
        ],
        [
            'nom' => 'Gousses de vanille Bourbon',
            'description' => 'Gousses de vanille Bourbon de la région SAVA, charnues et grasses, séchage lent traditionnel.',
            'prix' => 45000,
            'stock' => 96,
            'categorie' => 'Épices',
            'boutique' => 0,
            'photo' => '/images/product-vanille-bourbon.jpg',
        ],
        [
            'nom' => 'Poivre sauvage de Voatsiperifery',
            'description' => 'Poivre sauvage récolté en forêt humide de l\'Est, notes boisées et florales.',
            'prix' => 38000,
            'stock' => 60,
            'categorie' => 'Épices',
            'boutique' => 0,
            'photo' => '/images/product-vanille-bourbon.jpg',
        ],
        [
            'nom' => 'Coffret d\'épices des Hautes Terres',
            'description' => 'Assortiment de girofle, curcuma, poivre noir et baies roses, en coffret de palissandre.',
            'prix' => 72000,
            'stock' => 21,
            'categorie' => 'Épices',
            'boutique' => 0,
            'photo' => '/images/product-vanille-bourbon.jpg',
        ],
        [
            'nom' => 'Coupe de service en palissandre',
            'description' => 'Coupe sculptée dans un palissandre massif, finition huilée à la cire d\'abeille.',
            'prix' => 120000,
            'stock' => 3,
            'categorie' => 'Objets en bois',
            'boutique' => 1,
            'photo' => '/images/product-palisander-bowl.jpg',
        ],
        [
            'nom' => 'Planche à découper en bois de rose',
            'description' => 'Planche épaisse en bois de rose, veinage prononcé, chaque pièce est unique.',
            'prix' => 88000,
            'stock' => 14,
            'categorie' => 'Objets en bois',
            'boutique' => 1,
            'photo' => '/images/product-palisander-bowl.jpg',
        ],
        [
            'nom' => 'Collier plastron en corne de zébu',
            'description' => 'Collier plastron en corne de zébu polie, nuances ambre et noir. Pièce unique.',
            'prix' => 120000,
            'stock' => 12,
            'categorie' => 'Bijoux',
            'boutique' => 1,
            'photo' => '/images/product-collier-zebu.jpg',
        ],
        [
            'nom' => 'Bracelet en argent à motifs',
            'description' => 'Bracelet en argent gravé de motifs malgaches traditionnels, fermoir artisanal.',
            'prix' => 85000,
            'stock' => 8,
            'categorie' => 'Bijoux',
            'boutique' => 1,
            'photo' => '/images/product-silver-bracelet.jpg',
        ],
    ];

    public function run(): void
    {
        $categories = Categorie::query()->pluck('id', 'nom');
        $boutiques = Boutique::query()->orderBy('id')->pluck('id')->all();

        if ($boutiques === []) {
            throw new RuntimeException('Aucune boutique : lancez UtilisateurSeeder avant CatalogueSeeder.');
        }

        foreach (self::PRODUITS as $index => $produit) {
            $categorieId = $categories[$produit['categorie']] ?? null;

            if ($categorieId === null) {
                throw new RuntimeException("Catégorie « {$produit['categorie']} » absente : lancez CategorieSeeder avant.");
            }

            Produit::query()->updateOrCreate(
                ['nom' => $produit['nom']],
                [
                    'description' => $produit['description'],
                    'prix' => $produit['prix'],
                    'stock' => $produit['stock'],
                    'photos' => [$produit['photo']],
                    'boutique_id' => $boutiques[$produit['boutique']] ?? $boutiques[$index % count($boutiques)],
                    'categorie_id' => $categorieId,
                    'date_ajout' => now()->subDays(count(self::PRODUITS) - $index),
                ],
            );
        }
    }
}
