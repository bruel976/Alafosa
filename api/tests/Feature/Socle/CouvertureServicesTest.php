<?php

declare(strict_types=1);

namespace Tests\Feature\Socle;

use PHPUnit\Framework\Attributes\Test;
use ReflectionClass;
use ReflectionMethod;
use Tests\TestCase;

class CouvertureServicesTest extends TestCase
{
    private function fichiersDeService(): array
    {
        $fichiers = glob(app_path('Services/*.php'));

        $this->assertNotEmpty($fichiers, 'Aucun service trouvé dans app/Services.');

        return $fichiers ?: [];
    }

    #[Test]
    public function chaque_service_possede_un_test_unitaire_dedie(): void
    {
        foreach ($this->fichiersDeService() as $fichier) {
            $court = basename($fichier, '.php');

            $this->assertFileExists(
                base_path("tests/Unit/Services/{$court}Test.php"),
                "Le service {$court} n'a pas de test unitaire dédié "
                .'(PRD §7.2 : les services métier sont la cible principale des tests unitaires).',
            );
        }
    }

    #[Test]
    public function aucune_methode_publique_de_service_n_est_orpheline(): void
    {
        $sources = $this->contenuDesFichiers([
            base_path('tests/{Unit,Feature}/{,*/}*.php'),
            app_path('Http/Controllers/{,*/}*.php'),
            app_path('Http/Requests/{,*/}*.php'),
            app_path('Policies/*.php'),
            app_path('Services/*.php'),
        ]);

        foreach ($this->fichiersDeService() as $fichier) {
            $court = basename($fichier, '.php');
            $reflexion = new ReflectionClass('App\\Services\\'.$court);

            foreach ($reflexion->getMethods(ReflectionMethod::IS_PUBLIC) as $methode) {
                if ($methode->isConstructor() || $methode->getDeclaringClass()->getName() !== $reflexion->getName()) {
                    continue;
                }

                $appels = ['->'.$methode->getName().'(', '::'.$methode->getName().'('];
                $appelee = false;

                foreach ($sources as $contenu) {
                    foreach ($appels as $appel) {
                        if (str_contains($contenu, $appel)) {
                            $appelee = true;
                            break 2;
                        }
                    }
                }

                $this->assertTrue(
                    $appelee,
                    "{$court}::{$methode->getName()}() n'est appelée ni par un test, ni par un "
                    .'contrôleur, ni par un autre service : soit du code mort, soit une '
                    .'fonctionnalité livrée sans test.',
                );
            }
        }
    }

    private function contenuDesFichiers(array $motifs): array
    {
        $contenus = [];

        foreach ($motifs as $motif) {
            foreach (glob($motif, GLOB_BRACE) ?: [] as $fichier) {
                $contenus[] = (string) file_get_contents($fichier);
            }
        }

        return $contenus;
    }
}
